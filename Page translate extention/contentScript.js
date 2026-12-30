/**
 * Page Translator — content script.
 *
 * Runs in the extension's isolated world. It collects visible text nodes,
 * translates them with Google's web endpoint, and keeps the original text so
 * the page can be restored or re-translated into another language.
 */
(() => {
  "use strict";

  const STATE_FLAG = "__pageTranslatorStateV1";
  const MAX_CHUNK_CHARS = 2500;
  const CONCURRENCY = 1;
  const REQUEST_TIMEOUT_MS = 20000;
  const MAX_RETRIES = 2;
  const DYNAMIC_DELAY_MS = 900;
  const MAX_DYNAMIC_NODES = 300;

  const IGNORED_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "IFRAME",
    "CANVAS",
    "SVG",
    "MATH",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "PRE",
    "CODE",
    "KBD",
    "SAMP",
    "VAR",
  ]);

  // If the script is injected again (the background pings before doing so),
  // do not add a second listener or translate anything twice.
  if (globalThis[STATE_FLAG]) return;

  const state = {
    currentLanguage: null,
    lastSourceLanguage: null,
    originals: new WeakMap(),
    nodes: [],
    observer: null,
    dynamicTimer: 0,
    dynamicPending: false,
    translating: false,
    cache: new Map(),
    inflight: new Map(),
    lock: Promise.resolve(),
    lastProgress: 0,
    detectedLanguage: null,
    detectionPromise: null,
  };
  globalThis[STATE_FLAG] = state;

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function isIgnoredElement(element) {
    if (!(element instanceof Element)) return false;
    if (IGNORED_TAGS.has(element.tagName)) return true;
    if (element.closest("svg, math, template, iframe, canvas, noscript"))
      return true;
    if (element.closest('[contenteditable="true"], [contenteditable=""]'))
      return true;
    if (element.closest('[translate="no"]')) return true;
    return false;
  }

  function isVisible(node) {
    const element = node.parentElement;
    if (!element) return false;

    if (typeof element.checkVisibility === "function") {
      try {
        return element.checkVisibility({
          checkOpacity: true,
          checkVisibilityCSS: true,
        });
      } catch (_) {
        // Fall through to the manual check.
      }
    }

    let current = element;
    while (current && current !== document.documentElement) {
      if (!(current instanceof Element)) break;
      if (current.hidden) return false;
      const style = getComputedStyle(current);
      if (!style) return false;
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        return false;
      }
      current = current.parentElement;
    }

    // The CSS checks above are the authority. getClientRects() is not used as
    // a gate because layout-less environments (and some inline elements) report
    // zero rects even though the text is visible and selectable.
    return true;
  }

  function isTranslatableText(node) {
    if (node.nodeType !== Node.TEXT_NODE) return false;
    const text = node.nodeValue || "";
    if (!text.trim()) return false;
    if (!/\p{L}/u.test(text)) return false;
    if (text.trim().length === 1) return false;

    const parent = node.parentElement;
    if (!parent || isIgnoredElement(parent)) return false;
    return isVisible(node);
  }

  function collectTextNodes() {
    const nodes = [];
    if (!document.body) return nodes;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          return isTranslatableText(node)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        },
      },
    );

    let current = walker.nextNode();
    while (current) {
      nodes.push(current);
      current = walker.nextNode();
    }
    return nodes;
  }

  function chunkText(text, maxLength) {
    if (text.length <= maxLength) return [text];

    const chunks = [];
    let rest = text;
    while (rest.length > maxLength) {
      let split = rest.lastIndexOf(" ", maxLength);
      if (split <= Math.floor(maxLength * 0.5)) split = maxLength;

      // Prefer a sentence boundary when it is close to the limit.
      const sentence = rest.lastIndexOf(". ", maxLength);
      if (sentence > split) split = sentence;

      chunks.push(rest.slice(0, split));
      rest = rest.slice(split);
    }
    if (rest) chunks.push(rest);
    return chunks;
  }

  function withTimeout(promise, ms, message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const error = new Error(message);
        error.retryable = true;
        reject(error);
      }, ms);

      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }

  // Content scripts are subject to the page's CORS policy, so the actual HTTP
  // call is made by the service worker (which has host permissions). The
  // content script only orchestrates retries, caching, and progress.
  async function fetchTranslation(text, sourceLanguage, targetLanguage, mode) {
    const request = Promise.resolve()
      .then(() =>
        chrome.runtime.sendMessage({
          action: "translateText",
          text,
          sourceLanguage: sourceLanguage || "auto",
          targetLanguage,
          mode: mode || "translate",
        }),
      )
      .catch((error) => {
        const message =
          (error && error.message) ||
          "Could not reach the translation service.";
        const retryable =
          /Receiving end does not exist|Could not establish connection|message port closed/i.test(
            message,
          );
        return { ok: false, error: message, retryable };
      });

    const response = await withTimeout(
      request,
      REQUEST_TIMEOUT_MS,
      "Translation request timed out.",
    );

    if (!response || !response.ok) {
      const error = new Error(
        (response && response.error) || "Translation request failed.",
      );
      error.retryable = Boolean(response && response.retryable);
      throw error;
    }

    return response.data;
  }

  async function requestTranslation(text, targetLanguage, sourceLanguage) {
    const data = await fetchTranslation(
      text,
      sourceLanguage,
      targetLanguage,
      "translate",
    );

    if (!Array.isArray(data[0])) {
      const error = new Error("Unexpected translation API response");
      error.retryable = true;
      throw error;
    }

    const translated = data[0]
      .map((segment) =>
        Array.isArray(segment) && typeof segment[0] === "string"
          ? segment[0]
          : "",
      )
      .join("");

    if (!translated) {
      const error = new Error("Translation API returned an empty result");
      error.retryable = true;
      throw error;
    }

    return translated;
  }

  const LOCAL_LANGUAGE_WORDS = [
    [
      "en",
      [
        "the",
        "and",
        "is",
        "to",
        "of",
        "you",
        "for",
        "with",
        "this",
        "that",
        "are",
        "was",
        "can",
        "will",
        "translate",
      ],
    ],
    [
      "es",
      [
        "el",
        "la",
        "de",
        "que",
        "y",
        "en",
        "es",
        "los",
        "las",
        "por",
        "este",
        "está",
        "puede",
        "idioma",
        "origen",
        "traducir",
        "traducirlo",
        "otro",
        "página",
      ],
    ],
    [
      "fr",
      [
        "le",
        "la",
        "de",
        "et",
        "que",
        "est",
        "pas",
        "pour",
        "une",
        "les",
        "cette",
        "page",
        "français",
        "traduction",
        "langue",
        "source",
        "traduire",
        "dans",
        "autre",
      ],
    ],
    [
      "de",
      [
        "der",
        "die",
        "und",
        "ist",
        "nicht",
        "mit",
        "ein",
        "ich",
        "das",
        "zu",
        "dieser",
        "seite",
        "übersetzung",
        "sprache",
      ],
    ],
    [
      "it",
      [
        "il",
        "la",
        "di",
        "e",
        "che",
        "non",
        "per",
        "con",
        "una",
        "questa",
        "pagina",
        "traduzione",
        "lingua",
      ],
    ],
    [
      "pt",
      [
        "o",
        "a",
        "de",
        "e",
        "que",
        "em",
        "não",
        "do",
        "da",
        "esta",
        "página",
        "tradução",
        "idioma",
      ],
    ],
    [
      "nl",
      [
        "de",
        "het",
        "en",
        "van",
        "is",
        "niet",
        "een",
        "te",
        "op",
        "deze",
        "pagina",
        "vertaling",
      ],
    ],
    [
      "pl",
      [
        "i",
        "w",
        "nie",
        "się",
        "na",
        "z",
        "to",
        "jest",
        "jak",
        "ta",
        "strona",
        "tłumaczenia",
      ],
    ],
    [
      "tr",
      [
        "ve",
        "bu",
        "da",
        "bir",
        "ile",
        "değil",
        "ki",
        "olan",
        "sayfa",
        "çeviri",
      ],
    ],
    [
      "vi",
      [
        "của",
        "là",
        "và",
        "những",
        "các",
        "trong",
        "để",
        "không",
        "tôi",
        "trang",
        "dịch",
      ],
    ],
    [
      "id",
      [
        "dan",
        "yang",
        "di",
        "untuk",
        "dengan",
        "tidak",
        "ini",
        "atau",
        "halaman",
        "penerjemahan",
      ],
    ],
  ];

  function detectLanguageLocally(text) {
    const sample = text.toLowerCase();

    if (/[\u3040-\u30ff]/.test(sample)) return "ja";
    if (/[\uac00-\ud7af]/.test(sample)) return "ko";
    if (/[\u4e00-\u9fff]/.test(sample)) return "zh-CN";
    if (/[\u0400-\u04ff]/.test(sample)) return "ru";
    if (/[\u0600-\u06ff]/.test(sample)) return "ar";
    if (/[\u0590-\u05ff]/.test(sample)) return "he";
    if (/[\u0900-\u097f]/.test(sample)) return "hi";
    if (/[\u0e00-\u0e7f]/.test(sample)) return "th";
    if (/[\u0370-\u03ff]/.test(sample)) return "el";

    const tokens = new Set(sample.match(/\p{L}+/gu) || []);
    const scores = new Map();

    for (const [language, words] of LOCAL_LANGUAGE_WORDS) {
      let score = 0;
      for (const word of words) {
        if (tokens.has(word.toLowerCase())) score += 1;
      }
      if (score > 0) scores.set(language, score);
    }

    const ranked = Array.from(scores.entries()).sort((a, b) => b[1] - a[1]);
    if (ranked.length === 0) return null;

    const [topLanguage, topScore] = ranked[0];
    const secondScore = ranked[1] ? ranked[1][1] : 0;
    if (topScore < 2) return null;
    if (secondScore > 0 && topScore < secondScore * 1.5) return null;
    return topLanguage;
  }

  function buildLanguageSample() {
    const body = document.body;
    if (!body) return "";

    let text = "";
    if (typeof body.innerText === "string") text = body.innerText;
    else if (typeof body.innerText === "function") text = body.innerText();

    if (!text || !text.trim()) text = body.textContent || "";
    return text.replace(/\s+/g, " ").trim().slice(0, 4000);
  }

  async function requestDetection(sample) {
    const data = await fetchTranslation(sample, null, "en", "detect");
    const language =
      Array.isArray(data) && typeof data[2] === "string" ? data[2] : "";
    if (!language) {
      const error = new Error("Language detection returned no result");
      error.retryable = true;
      throw error;
    }
    return language.toLowerCase();
  }

  function retryDelay(error, attempt) {
    const message = (error && error.message) || "";
    const base = /429/.test(message) ? 2000 : 500;
    return base * 2 ** attempt;
  }

  async function detectLanguageWithRetry(sample) {
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      try {
        const language = await requestDetection(sample);
        if (language) return language;
        throw new Error("Language detection returned an empty result");
      } catch (error) {
        lastError = error;
        const retryable =
          !error ||
          error.name === "AbortError" ||
          error.retryable === true ||
          error.name === "TypeError";
        if (!retryable || attempt === MAX_RETRIES) break;
        await delay(retryDelay(error, attempt));
      }
    }

    throw lastError || new Error("Language detection failed");
  }

  async function detectPageLanguage(options = {}) {
    if (!options.force && state.lastSourceLanguage)
      return state.lastSourceLanguage;
    if (!options.force && state.detectedLanguage) return state.detectedLanguage;
    if (state.detectionPromise) return state.detectionPromise;

    const sample = buildLanguageSample();
    if (!sample) return null;

    const localLanguage = detectLanguageLocally(sample);
    if (localLanguage) {
      state.detectedLanguage = localLanguage;
      if (!state.lastSourceLanguage) state.lastSourceLanguage = localLanguage;
      return localLanguage;
    }

    state.detectionPromise = detectLanguageWithRetry(sample)
      .then((language) => {
        state.detectedLanguage = language;
        if (!state.lastSourceLanguage) state.lastSourceLanguage = language;
        return language;
      })
      .catch((error) => {
        console.warn("Page Translator: language detection failed", error);
        return null;
      })
      .finally(() => {
        state.detectionPromise = null;
      });

    return state.detectionPromise;
  }

  function sameLanguage(left, right) {
    if (!left || !right) return false;
    const a = left.toLowerCase();
    const b = right.toLowerCase();
    const aBase = a.split("-")[0];
    const bBase = b.split("-")[0];
    if (aBase !== bBase) return false;

    if (aBase === "zh") {
      const aRegion = a.split("-")[1] || "";
      const bRegion = b.split("-")[1] || "";
      if (aRegion && bRegion) return aRegion === bRegion;
      if (!bRegion) return aRegion === "hans" || aRegion === "hant";
      if (!aRegion) return bRegion === "hans" || bRegion === "hant";
    }
    return true;
  }

  async function translateChunkWithRetry(text, targetLanguage, sourceLanguage) {
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      try {
        const result = await requestTranslation(
          text,
          targetLanguage,
          sourceLanguage,
        );
        if (result && result.trim()) return result;
        throw new Error("Translation API returned an empty result");
      } catch (error) {
        lastError = error;
        const retryable =
          !error ||
          error.name === "AbortError" ||
          error.retryable === true ||
          error.name === "TypeError";
        if (!retryable || attempt === MAX_RETRIES) break;
        await delay(retryDelay(error, attempt));
      }
    }

    throw lastError || new Error("Translation failed");
  }

  function translateChunk(text, targetLanguage, sourceLanguage) {
    // Keep translations per target language and source language: restoring a
    // page and switching back must not reuse the wrong cached translation.
    const cacheKey = JSON.stringify([
      targetLanguage,
      sourceLanguage || "auto",
      text,
    ]);
    if (state.cache.has(cacheKey))
      return Promise.resolve(state.cache.get(cacheKey));
    if (state.inflight.has(cacheKey)) return state.inflight.get(cacheKey);

    const promise = translateChunkWithRetry(
      text,
      targetLanguage,
      sourceLanguage,
    )
      .then((result) => {
        state.cache.set(cacheKey, result);
        return result;
      })
      .finally(() => {
        state.inflight.delete(cacheKey);
      });

    state.inflight.set(cacheKey, promise);
    return promise;
  }

  async function mapWithConcurrency(items, limit, worker) {
    const results = new Array(items.length);
    let nextIndex = 0;

    const runners = Array.from(
      { length: Math.min(limit, items.length) },
      async () => {
        while (true) {
          const current = nextIndex;
          nextIndex += 1;
          if (current >= items.length) return;
          results[current] = await worker(items[current], current);
        }
      },
    );

    await Promise.all(runners);
    return results;
  }

  function reportProgress(completed, total) {
    const now = Date.now();
    if (now - state.lastProgress < 250 && completed !== total) return;
    state.lastProgress = now;
    try {
      const pending = chrome.runtime.sendMessage({
        action: "translateProgress",
        completed,
        total,
      });
      if (pending && typeof pending.catch === "function")
        pending.catch(() => {});
    } catch (_) {
      // The popup may be closed; progress is best-effort.
    }
  }

  function restoreOriginals() {
    let restored = 0;
    for (const node of state.nodes) {
      const original = state.originals.get(node);
      if (original === undefined) continue;
      if (node.parentNode) node.nodeValue = original;
      restored += 1;
    }
    state.nodes = [];
    state.originals = new WeakMap();
    state.currentLanguage = null;
    return restored;
  }

  async function translateNodes(nodes, targetLanguage, sourceLanguage) {
    const known = new Set(state.nodes);
    for (const node of nodes) {
      if (!state.originals.has(node)) state.originals.set(node, node.nodeValue);
      if (!known.has(node)) {
        state.nodes.push(node);
        known.add(node);
      }
    }

    const tasks = [];
    for (const node of nodes) {
      const original = state.originals.get(node);
      const chunks = chunkText(original, MAX_CHUNK_CHARS);
      chunks.forEach((text) => {
        tasks.push({ node, text });
      });
    }

    if (tasks.length === 0) {
      return {
        success: false,
        error: "No text to translate on this page.",
        sourceLanguage: sourceLanguage || null,
        targetLanguage,
      };
    }

    const results = new Array(tasks.length);
    const finalized = new Set();
    let completed = 0;

    const finalize = (index) => {
      if (finalized.has(index)) return;
      finalized.add(index);
      completed += 1;
      reportProgress(completed, tasks.length);
    };

    let queue = tasks.map((task, index) => ({ task, index }));
    let round = 0;

    // The first pass is fast. Two short follow-up passes with lower
    // concurrency give transient rate limits/timeouts a chance to recover.
    while (queue.length > 0 && round < 3) {
      const current = queue;
      queue = [];

      await mapWithConcurrency(
        current,
        round === 0 ? CONCURRENCY : 1,
        async ({ task, index }) => {
          try {
            const value = await translateChunk(
              task.text,
              targetLanguage,
              sourceLanguage,
            );
            results[index] = { ok: true, value };
            finalize(index);
          } catch (error) {
            const retryable = Boolean(error && error.retryable === true);
            results[index] = {
              ok: false,
              error:
                error && error.message ? error.message : "Translation failed",
              retryable,
            };
            if (retryable && round < 2) queue.push({ task, index });
            else finalize(index);
          }
        },
      );

      round += 1;
      if (queue.length > 0) await delay(2000 * round);
    }

    tasks.forEach((_, index) => {
      if (finalized.has(index)) return;
      results[index] = {
        ok: false,
        error: "Translation failed after retries.",
        retryable: false,
      };
      finalize(index);
    });

    const translationsByNode = new Map();
    let failedChunks = 0;

    results.forEach((result, index) => {
      const task = tasks[index];
      if (!result.ok) {
        failedChunks += 1;
        return;
      }
      if (!translationsByNode.has(task.node))
        translationsByNode.set(task.node, []);
      translationsByNode.get(task.node).push(result.value);
    });

    let translatedNodes = 0;
    for (const node of nodes) {
      const translations = translationsByNode.get(node);
      if (!translations || translations.length === 0) continue;
      if (
        translations.length !==
        chunkText(state.originals.get(node), MAX_CHUNK_CHARS).length
      )
        continue;

      const joined = translations.join("");
      const original = state.originals.get(node);
      if (joined === original) continue;

      node.nodeValue = joined;
      translatedNodes += 1;
    }

    return {
      success: translatedNodes > 0 || failedChunks === 0,
      partial: failedChunks > 0 && translatedNodes > 0,
      translatedNodes,
      failedChunks,
      totalChunks: tasks.length,
      errors: results
        .filter((result) => !result.ok)
        .map((result) => result.error),
      targetLanguage,
      sourceLanguage: sourceLanguage || null,
    };
  }

  async function translatePage(targetLanguage, options = {}) {
    if (!targetLanguage) {
      return { success: false, error: "No target language selected." };
    }

    const run = state.lock.then(async () => {
      if (state.translating) {
        // The queue should prevent this, but keep it safe.
        return { success: false, error: "Translation already in progress." };
      }

      let sourceLanguage = options.sourceLanguage || state.lastSourceLanguage;
      if (!sourceLanguage) {
        sourceLanguage = await detectPageLanguage({
          force: Boolean(options.forceDetect),
        });
      }

      if (state.currentLanguage === targetLanguage && !options.force) {
        const known = new Set(state.nodes);
        const hasNewContent = collectTextNodes().some(
          (node) => !known.has(node),
        );
        if (!hasNewContent) {
          return {
            success: true,
            alreadyTranslated: true,
            targetLanguage,
            sourceLanguage: sourceLanguage || state.lastSourceLanguage,
            translatedNodes: state.nodes.length,
          };
        }
      }

      if (
        options.auto &&
        sourceLanguage &&
        sameLanguage(sourceLanguage, targetLanguage)
      ) {
        return {
          success: true,
          skipped: true,
          sourceLanguage,
          targetLanguage,
          reason: "This page is already in the target language.",
        };
      }

      if (state.currentLanguage && state.currentLanguage !== targetLanguage) {
        restoreOriginals();
      }

      const nodes = collectTextNodes();
      if (nodes.length === 0) {
        return {
          success: false,
          error: "No translatable text found on this page.",
          sourceLanguage: sourceLanguage || null,
          targetLanguage,
        };
      }

      state.translating = true;
      try {
        const result = await translateNodes(
          nodes,
          targetLanguage,
          sourceLanguage,
        );
        if (result.translatedNodes > 0) {
          state.currentLanguage = targetLanguage;
          if (sourceLanguage) state.lastSourceLanguage = sourceLanguage;
        }
        return result;
      } finally {
        state.translating = false;
      }
    });

    state.lock = run.then(
      () => {},
      () => {},
    );
    return run;
  }

  function startDynamicObserver() {
    if (state.observer || !document.documentElement) return;
    if (typeof MutationObserver === "undefined") return;

    state.observer = new MutationObserver(() => {
      if (state.currentLanguage === null) return;
      if (state.dynamicPending) return;
      state.dynamicPending = true;
      clearTimeout(state.dynamicTimer);
      state.dynamicTimer = setTimeout(() => {
        state.dynamicPending = false;
        translateDynamicNodes().catch((error) => {
          console.warn("Page Translator: dynamic translation failed", error);
        });
      }, DYNAMIC_DELAY_MS);
    });

    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function stopDynamicObserver() {
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    clearTimeout(state.dynamicTimer);
    state.dynamicPending = false;
  }

  async function translateDynamicNodes() {
    if (!state.currentLanguage) return;

    const run = state.lock.then(async () => {
      if (state.translating || !state.currentLanguage) return;

      const pending = collectTextNodes().filter(
        (node) => !state.originals.has(node),
      );
      if (pending.length === 0) return;

      const selected = pending.slice(0, MAX_DYNAMIC_NODES);
      if (pending.length > selected.length) {
        console.info("Page Translator: deferred some new text nodes");
      }

      state.translating = true;
      try {
        const result = await translateNodes(
          selected,
          state.currentLanguage,
          state.lastSourceLanguage,
        );
        if (!result.success) {
          console.info("Page Translator: no new text to translate");
        }
      } catch (error) {
        console.warn("Page Translator: dynamic translation failed", error);
      } finally {
        state.translating = false;
      }
    });

    state.lock = run.then(
      () => {},
      () => {},
    );
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || typeof message !== "object") return false;

    if (message.action === "ping") {
      sendResponse({
        ok: true,
        currentLanguage: state.currentLanguage,
        lastSourceLanguage: state.lastSourceLanguage,
      });
      return false;
    }

    if (message.action === "getState") {
      sendResponse({
        currentLanguage: state.currentLanguage,
        lastSourceLanguage: state.lastSourceLanguage,
        translatedNodes: state.nodes.length,
      });
      return false;
    }

    if (message.action === "detectLanguage") {
      detectPageLanguage({ force: Boolean(message.force) })
        .then((language) => sendResponse({ success: true, language }))
        .catch((error) =>
          sendResponse({
            success: false,
            error: (error && error.message) || "Language detection failed.",
          }),
        );
      return true;
    }

    if (message.action === "restorePage") {
      const run = state.lock.then(() => ({
        success: true,
        restoredNodes: restoreOriginals(),
      }));
      state.lock = run.then(
        () => {},
        () => {},
      );
      run.then(sendResponse).catch((error) =>
        sendResponse({
          success: false,
          error: (error && error.message) || "Restore failed.",
        }),
      );
      return true;
    }

    if (message.action === "setAutoTranslate") {
      if (message.enabled) startDynamicObserver();
      else stopDynamicObserver();
      sendResponse({ ok: true });
      return false;
    }

    if (message.action === "translatePage") {
      translatePage(message.targetLanguage, {
        force: Boolean(message.force),
        auto: Boolean(message.auto),
        forceDetect: Boolean(message.forceDetect),
      })
        .then(sendResponse)
        .catch((error) => {
          sendResponse({
            success: false,
            error: (error && error.message) || "Translation failed.",
          });
        });
      return true;
    }

    return false;
  });

  chrome.storage.sync.get({ autoTranslate: false }, (settings) => {
    if (settings && settings.autoTranslate) startDynamicObserver();
  });
})();
