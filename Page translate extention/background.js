/**
 * Page Translator — service worker.
 *
 * Owns the default settings, auto-translation on navigation, the popup's
 * message routing, and the keyboard shortcut.
 */

const DEFAULT_SETTINGS = {
  targetLanguage: "en",
  autoTranslate: false,
};

const handledTabs = new Map(); // tabId -> "url|language" for the current document
const autoAttempts = new Map(); // tabId -> retry count

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getSettings() {
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return {
    targetLanguage: settings.targetLanguage || DEFAULT_SETTINGS.targetLanguage,
    autoTranslate: Boolean(settings.autoTranslate),
  };
}

function describeError(error) {
  const raw = String((error && error.message) || error || "");
  if (
    /cannot access contents|cannot be accessed|must request permission|not allowed to inspect/i.test(
      raw,
    )
  ) {
    return "This page cannot be read by extensions (browser or internal page).";
  }
  if (
    /receiving end does not exist|could not establish connection|no receiver|message port closed/i.test(
      raw,
    )
  ) {
    return "This page is not ready or has navigated. Try again.";
  }
  return raw || "Translation failed.";
}

let lastGoogleRequestAt = 0;
const GOOGLE_CLIENT = "gtx";
const GOOGLE_MIN_INTERVAL_MS = 800;
let googleRequestChain = Promise.resolve();

function enqueueGoogleRequest(task) {
  const run = googleRequestChain.then(task, task);
  googleRequestChain = run.then(
    () => {},
    () => {},
  );
  return run;
}

async function fetchGoogleData(text, sourceLanguage, targetLanguage) {
  return enqueueGoogleRequest(async () => {
    // The public endpoint is unofficial and burst-sensitive. Serialize
    // requests and pace them so a full page does not trip a rate limit.
    const waitMs = lastGoogleRequestAt + GOOGLE_MIN_INTERVAL_MS - Date.now();
    if (waitMs > 0) await delay(waitMs);
    lastGoogleRequestAt = Date.now();

    const url = new URL("https://translate.googleapis.com/translate_a/single");
    url.searchParams.set("client", GOOGLE_CLIENT);
    url.searchParams.set("sl", sourceLanguage || "auto");
    url.searchParams.set("tl", targetLanguage);
    url.searchParams.set("dt", "t");
    url.searchParams.set("q", text);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(url, {
        credentials: "omit",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const error = new Error(`Translation API returned ${response.status}`);
        error.retryable = response.status === 429 || response.status >= 500;
        throw error;
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        const error = new Error("Unexpected translation API response");
        error.retryable = true;
        throw error;
      }
      return data;
    } catch (error) {
      if (error && error.name === "AbortError") {
        const timeout = new Error("Translation request timed out");
        timeout.retryable = true;
        throw timeout;
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  });
}

let lastMyMemoryRequestAt = 0;
const MYMEMORY_MIN_INTERVAL_MS = 300;
let myMemoryRequestChain = Promise.resolve();

function enqueueMyMemoryRequest(task) {
  const run = myMemoryRequestChain.then(task, task);
  myMemoryRequestChain = run.then(
    () => {},
    () => {},
  );
  return run;
}

async function fetchMyMemory(text, sourceLanguage, targetLanguage) {
  return enqueueMyMemoryRequest(async () => {
    const waitMs =
      lastMyMemoryRequestAt + MYMEMORY_MIN_INTERVAL_MS - Date.now();
    if (waitMs > 0) await delay(waitMs);
    lastMyMemoryRequestAt = Date.now();

    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", text);
    url.searchParams.set(
      "langpair",
      `${sourceLanguage && sourceLanguage !== "auto" ? sourceLanguage : "autodetect"}|${targetLanguage}`,
    );

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(url, {
        credentials: "omit",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const error = new Error(`MyMemory returned ${response.status}`);
        error.retryable = response.status === 429 || response.status >= 500;
        throw error;
      }

      const data = await response.json();
      const translated =
        data && data.responseData && data.responseData.translatedText;

      if (
        !translated ||
        /QUERY_LIMIT_EXCEEDED|MYMEMORY WARNING/i.test(translated)
      ) {
        const error = new Error("MyMemory returned no translation");
        error.retryable = true;
        throw error;
      }

      // Normalize to the shape the content script already understands.
      return [
        [[translated, text]],
        null,
        (sourceLanguage || "auto").toLowerCase(),
      ];
    } catch (error) {
      if (error && error.name === "AbortError") {
        const timeout = new Error("Translation request timed out");
        timeout.retryable = true;
        throw timeout;
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  });
}

// Google's public endpoint gives better quality than MyMemory, but it is
// burst-sensitive. Use it for translation and fall back to MyMemory when it is
// rate-limited or unavailable; both return the same array shape.
async function requestTranslation(text, sourceLanguage, targetLanguage) {
  try {
    return await fetchGoogleData(text, sourceLanguage, targetLanguage);
  } catch (error) {
    if (!error || !error.retryable) throw error;
    return await fetchMyMemory(text, sourceLanguage, targetLanguage);
  }
}

async function ensureContentScript(tabId) {
  try {
    await Promise.race([
      chrome.tabs.sendMessage(tabId, { action: "ping" }),
      delay(1000).then(() => {
        throw new Error("Timed out waiting for the content script.");
      }),
    ]);
    return;
  } catch (_) {
    // Either the script is not present yet or it was not ready; inject it.
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["contentScript.js"],
    });
    await delay(50);
  } catch (error) {
    throw new Error(describeError(error));
  }
}

async function translateTab(tabId, targetLanguage, options = {}) {
  await ensureContentScript(tabId);

  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: "translatePage",
      targetLanguage,
      auto: Boolean(options.auto),
    });
    return response || { success: false, error: "No response from the page." };
  } catch (error) {
    throw new Error(describeError(error));
  }
}

async function restoreTab(tabId) {
  await ensureContentScript(tabId);

  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: "restorePage",
    });
    return response || { success: false, error: "No response from the page." };
  } catch (error) {
    throw new Error(describeError(error));
  }
}

async function getTabState(tabId) {
  await ensureContentScript(tabId);

  try {
    return (
      (await chrome.tabs.sendMessage(tabId, { action: "getState" })) || {
        currentLanguage: null,
        translatedNodes: 0,
      }
    );
  } catch (error) {
    throw error;
  }
}

async function setBadge(tabId, response) {
  const success = Boolean(response && response.success);
  await chrome.action
    .setBadgeText({ tabId, text: success ? "✓" : "!" })
    .catch(() => {});
  await chrome.action
    .setBadgeBackgroundColor({
      tabId,
      color: success ? "#15803d" : "#b91c1c",
    })
    .catch(() => {});

  setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
  }, 4000);
}

async function handleAutoTranslate(tabId, url) {
  try {
    const { autoTranslate, targetLanguage } = await getSettings();
    if (!autoTranslate) return;

    const marker = `${url}|${targetLanguage}`;
    if (handledTabs.get(tabId) === marker) return;

    const attempts = (autoAttempts.get(tabId) || 0) + 1;
    if (attempts > 2) return;
    autoAttempts.set(tabId, attempts);

    const response = await translateTab(tabId, targetLanguage, { auto: true });

    if (response && (response.success || response.skipped)) {
      handledTabs.set(tabId, marker);
      autoAttempts.delete(tabId);
    } else if (attempts < 2) {
      setTimeout(() => {
        handleAutoTranslate(tabId, url);
      }, 2000 * attempts);
    }
  } catch (error) {
    console.warn(
      "Page Translator: auto translation failed:",
      error && error.message ? error.message : error,
    );
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.sync.get(null);
  const defaults = {};
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (stored[key] === undefined) defaults[key] = value;
  }
  if (Object.keys(defaults).length > 0) {
    await chrome.storage.sync.set(defaults);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== "object") return false;

  // Progress notifications from the content script are informational; the
  // popup has its own listener and must not be asked for a response.
  if (message.action === "translateProgress") return false;

  if (message.action === "translateText") {
    const isDetection = message.mode === "detect";
    const request = isDetection
      ? fetchGoogleData(
          message.text,
          message.sourceLanguage,
          message.targetLanguage,
        )
      : requestTranslation(
          message.text,
          message.sourceLanguage,
          message.targetLanguage,
        );

    request
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error.message || "Translation request failed.",
          retryable: Boolean(error.retryable),
        }),
      );
    return true;
  }

  if (message.action === "translatePage") {
    const tabId =
      Number(message.tabId) || (sender.tab && sender.tab.id) || null;
    if (!tabId) {
      sendResponse({ success: false, error: "No tab available." });
      return false;
    }

    translateTab(tabId, message.targetLanguage, { auto: Boolean(message.auto) })
      .then(sendResponse)
      .catch((error) =>
        sendResponse({
          success: false,
          error: error.message || "Translation failed.",
        }),
      );
    return true;
  }

  if (message.action === "restorePage") {
    const tabId =
      Number(message.tabId) || (sender.tab && sender.tab.id) || null;
    if (!tabId) {
      sendResponse({ success: false, error: "No tab available." });
      return false;
    }

    restoreTab(tabId)
      .then(sendResponse)
      .catch((error) =>
        sendResponse({
          success: false,
          error: error.message || "Restore failed.",
        }),
      );
    return true;
  }

  if (message.action === "getState") {
    const tabId =
      Number(message.tabId) || (sender.tab && sender.tab.id) || null;
    if (!tabId) {
      sendResponse({ currentLanguage: null, translatedNodes: 0 });
      return false;
    }

    getTabState(tabId)
      .then(sendResponse)
      .catch((error) =>
        sendResponse({
          currentLanguage: null,
          translatedNodes: 0,
          error: error.message,
        }),
      );
    return true;
  }

  if (message.action === "ensureContent") {
    const tabId = Number(message.tabId);
    if (!tabId) {
      sendResponse({ ok: false, error: "No tab available." });
      return false;
    }

    ensureContentScript(tabId)
      .then(() => sendResponse({ ok: true }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error.message || "Could not prepare this page.",
        }),
      );
    return true;
  }

  if (message.action === "setAutoTranslate") {
    const tabId = Number(message.tabId);
    if (!tabId) {
      sendResponse({ ok: false, error: "No tab available." });
      return false;
    }

    ensureContentScript(tabId)
      .then(() =>
        chrome.tabs.sendMessage(tabId, {
          action: "setAutoTranslate",
          enabled: Boolean(message.enabled),
        }),
      )
      .then(() => sendResponse({ ok: true }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error.message || "Could not update the page.",
        }),
      );
    return true;
  }

  return false;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "loading") {
    // A new document is loading; any auto-translation marker is stale.
    handledTabs.delete(tabId);
    autoAttempts.delete(tabId);
    return;
  }

  if (changeInfo.status !== "complete") return;
  if (!tab || !tab.url || !/^https?:/i.test(tab.url)) return;

  void handleAutoTranslate(tabId, tab.url);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  handledTabs.delete(tabId);
  autoAttempts.delete(tabId);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  if (changes.autoTranslate) {
    handledTabs.clear();
    autoAttempts.clear();
  }
  if (changes.targetLanguage) autoAttempts.clear();
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "translate-page") return;

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    if (!tab || !tab.id) return;

    const { targetLanguage } = await getSettings();
    const response = await translateTab(tab.id, targetLanguage);
    await setBadge(tab.id, response);
  } catch (error) {
    console.warn(
      "Page Translator: keyboard shortcut failed:",
      error && error.message ? error.message : error,
    );
  }
});
