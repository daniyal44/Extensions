const LANGUAGE_MAP = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  nl: "Dutch",
  ru: "Russian",
  pl: "Polish",
  uk: "Ukrainian",
  cs: "Czech",
  tr: "Turkish",
  ar: "Arabic",
  he: "Hebrew",
  fa: "Persian",
  hi: "Hindi",
  ur: "Urdu",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  mr: "Marathi",
  gu: "Gujarati",
  pa: "Punjabi",
  th: "Thai",
  vi: "Vietnamese",
  id: "Indonesian",
  ms: "Malay",
  ja: "Japanese",
  ko: "Korean",
  "zh-CN": "Chinese (Simplified)",
  "zh-TW": "Chinese (Traditional)",
  el: "Greek",
  hu: "Hungarian",
  ro: "Romanian",
  bg: "Bulgarian",
  hr: "Croatian",
  sk: "Slovak",
  sl: "Slovenian",
  lt: "Lithuanian",
  lv: "Latvian",
  et: "Estonian",
  fi: "Finnish",
  da: "Danish",
  no: "Norwegian",
  sv: "Swedish",
};

const targetSelect = document.getElementById("targetLanguage");
const translateButton = document.getElementById("translateButton");
const restoreButton = document.getElementById("restoreButton");
const autoSwitch = document.getElementById("autoTranslate");
const statusArea = document.getElementById("status");
const pageInfo = document.getElementById("pageInfo");
const sourceName = document.getElementById("sourceName");
const sourceCode = document.getElementById("sourceCode");
const sourceDot = document.getElementById("sourceDot");
const targetName = document.getElementById("targetName");
const targetPill = document.getElementById("targetPill");
const micButton = document.getElementById("micButton");
const micLabel = document.getElementById("micLabel");
const voiceStatus = document.getElementById("voiceStatus");
const voiceSource = document.getElementById("voiceSource");
const voiceResult = document.getElementById("voiceResult");
const voiceCopy = document.getElementById("voiceCopy");
const voiceClear = document.getElementById("voiceClear");

let currentTab = null;
let currentSource = null;
let sourceMode = "auto";
let translated = false;
let busyAction = null;
let voiceSourceTouched = false;
let recognition = null;
let listening = false;
let voiceBusy = false;

function languageName(code) {
  return LANGUAGE_MAP[code] || code || "a language";
}

function setStatus(message, state = "info") {
  statusArea.textContent = message;
  statusArea.dataset.state = state;
}

function isTranslatableUrl(url) {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
      return false;
    if (parsed.pathname.toLowerCase().endsWith(".pdf")) return false;
    if (parsed.hostname === "chromewebstore.google.com") return false;
    if (
      parsed.hostname === "chrome.google.com" &&
      parsed.pathname.startsWith("/webstore")
    )
      return false;
    return true;
  } catch (_) {
    return false;
  }
}

function updateButtons() {
  const busy = Boolean(busyAction);
  const pageAvailable =
    Boolean(currentTab) && isTranslatableUrl(currentTab.url);

  translateButton.disabled = busy || !pageAvailable;
  restoreButton.disabled = busy || !translated;
  autoSwitch.disabled = busy;

  translateButton.textContent =
    busy && busyAction === "translate"
      ? "Translating…"
      : "Detect & translate page";
  restoreButton.textContent =
    busy && busyAction === "restore" ? "Restoring…" : "Show original";
}

function setBusy(action) {
  busyAction = action;
  updateButtons();
}

function populateLanguages() {
  if (voiceSource.options.length === 0) {
    for (const [code, name] of Object.entries(LANGUAGE_MAP)) {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = name;
      voiceSource.appendChild(option);
    }
  }

  if (targetSelect.options.length === 0) {
    for (const [code, name] of Object.entries(LANGUAGE_MAP)) {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = name;
      targetSelect.appendChild(option);
    }
  }
}

function ensureVoiceSourceOption(code) {
  if (!code) return;
  const exists = Array.from(voiceSource.options).some(
    (option) => option.value === code,
  );
  if (exists) return;

  const option = document.createElement("option");
  option.value = code;
  option.textContent = languageName(code);
  voiceSource.appendChild(option);
}

function syncVoiceSource() {
  if (voiceSourceTouched || !currentSource) return;
  ensureVoiceSourceOption(currentSource);
  voiceSource.value = currentSource;
}

function ensureLanguageOption(code) {
  if (!code) return;
  const exists = Array.from(targetSelect.options).some(
    (option) => option.value === code,
  );
  if (exists) return;

  const option = document.createElement("option");
  option.value = code;
  option.textContent = languageName(code);
  targetSelect.appendChild(option);
}

function renderLanguageFlow() {
  if (currentSource) {
    sourceName.textContent = languageName(currentSource);
    sourceCode.textContent = currentSource.toLowerCase();
    sourceDot.className =
      sourceMode === "detecting"
        ? "status-dot detecting"
        : "status-dot detected";
    sourceName.title = `Detected source: ${languageName(currentSource)}`;
  } else if (sourceMode === "detecting") {
    sourceName.textContent = "Detecting…";
    sourceCode.textContent = "";
    sourceDot.className = "status-dot detecting";
  } else {
    sourceName.textContent = "Auto";
    sourceCode.textContent = "";
    sourceDot.className = "status-dot";
  }

  targetName.textContent = languageName(targetSelect.value);
  targetPill.title = `Target: ${languageName(targetSelect.value)}`;
}

function setSourceLanguage(code, mode = code ? "detected" : "auto") {
  currentSource = code || null;
  sourceMode = mode;
  syncVoiceSource();
  renderLanguageFlow();
}

async function detectSource() {
  if (!currentTab || !isTranslatableUrl(currentTab.url)) {
    setSourceLanguage(null, "auto");
    return false;
  }

  setSourceLanguage(null, "detecting");

  const detect = async () =>
    chrome.tabs.sendMessage(currentTab.id, { action: "detectLanguage" });

  try {
    let response;
    try {
      response = await detect();
    } catch (_) {
      // The content script may be missing on a tab that was open before the
      // extension was installed/reloaded; inject it and try once more.
      const ensured = await chrome.runtime
        .sendMessage({ action: "ensureContent", tabId: currentTab.id })
        .catch(() => null);
      if (!ensured || !ensured.ok) {
        setSourceLanguage(null, "auto");
        return false;
      }
      response = await detect();
    }

    if (response && response.success && response.language) {
      setSourceLanguage(response.language, "detected");
      return true;
    }

    setSourceLanguage(null, "auto");
    return false;
  } catch (_) {
    setSourceLanguage(null, "auto");
    return false;
  }
}

function renderPageInfo(tab) {
  if (!tab) {
    pageInfo.textContent = "No active page";
    return;
  }

  let hostname = "";
  try {
    hostname = new URL(tab.url).hostname;
  } catch (_) {
    hostname = tab.url;
  }

  pageInfo.textContent = tab.title || hostname;
  pageInfo.title = tab.title || hostname;
}

async function translateCurrentPage() {
  if (!currentTab || busyAction || !isTranslatableUrl(currentTab.url)) return;

  const targetLanguage = targetSelect.value;
  if (!targetLanguage) return;

  setBusy("translate");
  setStatus(`Translating to ${languageName(targetLanguage)}…`, "info");

  try {
    await chrome.storage.sync.set({ targetLanguage });

    const response = await chrome.runtime.sendMessage({
      action: "translatePage",
      tabId: currentTab.id,
      targetLanguage,
    });

    if (!response) {
      setStatus("No response from the page. Try again.", "error");
      return;
    }

    if (response.sourceLanguage) {
      currentSource = response.sourceLanguage;
      sourceMode = "detected";
      renderLanguageFlow();
    }

    if (response.skipped) {
      translated = false;
      updateButtons();
      setStatus(
        response.reason ||
          `This page is already in ${languageName(targetLanguage)}.`,
        "info",
      );
      return;
    }

    if (response.success) {
      translated = true;
      updateButtons();

      if (response.alreadyTranslated) {
        setStatus(
          `Already translated to ${languageName(targetLanguage)}.`,
          "info",
        );
      } else if (response.partial) {
        const sourceNote = currentSource
          ? `Detected ${languageName(currentSource)}. `
          : "";
        setStatus(
          `${sourceNote}Translated ${response.translatedNodes} phrases; ${response.failedChunks} small chunks could not be translated.`,
          "warning",
        );
      } else if (response.translatedNodes === 0) {
        setStatus("No text changes were needed.", "info");
      } else {
        const sourceNote = currentSource
          ? `Detected ${languageName(currentSource)}. `
          : "";
        setStatus(
          `${sourceNote}Translated ${response.translatedNodes} phrases to ${languageName(targetLanguage)}.`,
          "success",
        );
      }
    } else {
      setStatus(response.error || "Translation failed.", "error");
    }
  } catch (error) {
    setStatus((error && error.message) || "Translation failed.", "error");
  } finally {
    setBusy(null);
  }
}

async function restoreCurrentPage() {
  if (
    !currentTab ||
    busyAction ||
    !translated ||
    !isTranslatableUrl(currentTab.url)
  )
    return;

  setBusy("restore");
  setStatus("Restoring original text…", "info");

  try {
    const response = await chrome.runtime.sendMessage({
      action: "restorePage",
      tabId: currentTab.id,
    });

    if (response && response.success) {
      translated = false;
      updateButtons();
      renderLanguageFlow();
      setStatus(
        response.restoredNodes > 0
          ? `Restored the original ${currentSource ? languageName(currentSource) : "page"} text (${response.restoredNodes} sections).`
          : "The page is already in its original language.",
        "success",
      );
    } else {
      setStatus(
        (response && response.error) || "Could not restore the page.",
        "error",
      );
    }
  } catch (error) {
    setStatus(
      (error && error.message) || "Could not restore the page.",
      "error",
    );
  } finally {
    setBusy(null);
  }
}

function setVoiceStatus(message, state = "info") {
  voiceStatus.textContent = message;
  voiceStatus.dataset.state = state;
}

function updateMicButton() {
  micButton.classList.toggle("listening", listening);
  micButton.setAttribute("aria-pressed", listening ? "true" : "false");
  micLabel.textContent = listening ? "Stop listening" : "Speak to translate";
}

async function translateVoiceText(text, sourceLanguage) {
  if (voiceBusy) return;

  voiceBusy = true;
  setVoiceStatus("Translating spoken text…", "info");

  try {
    const response = await chrome.runtime.sendMessage({
      action: "translateText",
      text,
      sourceLanguage: sourceLanguage || "auto",
      targetLanguage: targetSelect.value,
      mode: "translate",
    });

    if (!response || !response.ok) {
      throw new Error((response && response.error) || "Translation failed.");
    }

    const data = response.data;
    const translated = Array.isArray(data && data[0])
      ? data[0]
          .map((segment) =>
            Array.isArray(segment) && typeof segment[0] === "string"
              ? segment[0]
              : "",
          )
          .join("")
      : "";

    if (!translated.trim()) {
      throw new Error("Translation service returned an empty result.");
    }

    voiceResult.value = translated;
    voiceCopy.disabled = false;
    setVoiceStatus(
      `Translated ${text.length} characters from ${languageName(
        sourceLanguage,
      )} to ${languageName(targetSelect.value)}.`,
      "success",
    );
  } catch (error) {
    setVoiceStatus(
      (error && error.message) || "Could not translate spoken text.",
      "error",
    );
  } finally {
    voiceBusy = false;
  }
}

function stopListening() {
  if (recognition) {
    try {
      recognition.stop();
    } catch (_) {
      // The recognition object may already be stopped.
    }
  }
  listening = false;
  recognition = null;
  updateMicButton();
}

async function startVoiceListening() {
  if (voiceBusy) {
    setVoiceStatus(
      "Please wait for the current translation to finish.",
      "warning",
    );
    return;
  }

  if (listening) {
    stopListening();
    setVoiceStatus("Stopped listening.", "info");
    return;
  }

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setVoiceStatus(
      "Speech recognition is not supported in this browser. Try Chrome or Edge.",
      "error",
    );
    return;
  }

  const language =
    voiceSource.value || currentSource || targetSelect.value || "en";
  voiceResult.value = "";
  voiceCopy.disabled = true;
  setVoiceStatus("Listening… speak now.", "info");
  updateMicButton();

  recognition = new SpeechRecognition();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    listening = true;
    updateMicButton();
    setVoiceStatus("Listening… speak now.", "info");
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results || [])
      .map((result) => (result && result[0] ? result[0].transcript : ""))
      .join(" ")
      .trim();

    if (!transcript) return;

    setVoiceStatus(`Heard: ${transcript}`, "info");
    void translateVoiceText(transcript, language);
  };

  recognition.onerror = (event) => {
    listening = false;
    recognition = null;
    updateMicButton();

    if (event.error === "not-allowed") {
      setVoiceStatus(
        "Microphone access was blocked. Allow it for this extension and try again.",
        "error",
      );
    } else if (event.error === "no-speech") {
      setVoiceStatus("No speech was detected. Try again.", "info");
    } else {
      setVoiceStatus(`Speech error: ${event.error}`, "error");
    }
  };

  recognition.onend = () => {
    listening = false;
    recognition = null;
    updateMicButton();
    if (!voiceResult.value) setVoiceStatus("No speech was detected.", "info");
  };

  try {
    recognition.start();
  } catch (_) {
    listening = false;
    recognition = null;
    updateMicButton();
    setVoiceStatus("Could not start speech recognition.", "error");
  }
}

micButton.addEventListener("click", () => {
  void startVoiceListening();
});

voiceSource.addEventListener("change", () => {
  voiceSourceTouched = true;

  if (listening) {
    stopListening();
    setVoiceStatus(
      "Speaking language changed. Press the microphone again.",
      "info",
    );
    return;
  }

  setVoiceStatus(
    `Speaking language: ${languageName(voiceSource.value)}.`,
    "info",
  );
});

voiceClear.addEventListener("click", () => {
  voiceResult.value = "";
  voiceCopy.disabled = true;
  setVoiceStatus("Voice input cleared.", "info");
});

voiceCopy.addEventListener("click", async () => {
  if (!voiceResult.value) return;

  try {
    await navigator.clipboard.writeText(voiceResult.value);
    setVoiceStatus("Translation copied to the clipboard.", "success");
  } catch (_) {
    voiceResult.focus();
    voiceResult.select();
    try {
      document.execCommand("copy");
      setVoiceStatus("Translation copied to the clipboard.", "success");
    } catch (copyError) {
      setVoiceStatus("Could not copy the translation.", "error");
    }
  }
});

async function init() {
  populateLanguages();

  const settings = await chrome.storage.sync.get({
    targetLanguage: "en",
    autoTranslate: false,
  });

  ensureLanguageOption(settings.targetLanguage);
  targetSelect.value = settings.targetLanguage || "en";
  autoSwitch.checked = Boolean(settings.autoTranslate);

  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  currentTab = tab || null;
  renderPageInfo(currentTab);

  if (!currentTab || !isTranslatableUrl(currentTab.url)) {
    setSourceLanguage(null, "auto");
    renderLanguageFlow();
    setStatus("This page cannot be translated by an extension.", "error");
    updateButtons();
    return;
  }

  try {
    const state = await chrome.runtime.sendMessage({
      action: "getState",
      tabId: currentTab.id,
    });

    if (state && state.currentLanguage) {
      translated = true;
      targetSelect.value = state.currentLanguage;
      ensureLanguageOption(state.currentLanguage);

      if (state.lastSourceLanguage) {
        setSourceLanguage(state.lastSourceLanguage, "detected");
        setStatus(
          `Page translated from ${languageName(state.lastSourceLanguage)} to ${languageName(state.currentLanguage)}.`,
          "success",
        );
      } else {
        setSourceLanguage(null, "auto");
        setStatus(
          `Page translated to ${languageName(state.currentLanguage)}. Source language was not recorded.`,
          "warning",
        );
      }
    } else {
      setSourceLanguage(null, "detecting");
      setStatus("Detecting source language…", "info");
      const detected = await detectSource();
      setStatus(
        detected
          ? `Source language detected: ${languageName(currentSource)}. Ready to translate.`
          : "Ready to translate this page. The source language will be detected automatically.",
        "info",
      );
    }
  } catch (_) {
    setSourceLanguage(null, "detecting");
    void detectSource();
    setStatus("Ready to translate this page.", "info");
  }

  if (!voiceSourceTouched) {
    ensureVoiceSourceOption(currentSource || targetSelect.value || "en");
    voiceSource.value = currentSource || targetSelect.value || "en";
  }

  renderLanguageFlow();
  updateButtons();
}

targetSelect.addEventListener("change", async () => {
  const language = targetSelect.value;
  renderLanguageFlow();

  try {
    await chrome.storage.sync.set({ targetLanguage: language });

    if (autoSwitch.checked && currentTab && isTranslatableUrl(currentTab.url)) {
      await translateCurrentPage();
    } else {
      setStatus(`Target language: ${languageName(language)}.`, "info");
    }
  } catch (error) {
    setStatus(
      (error && error.message) || "Could not save the target language.",
      "error",
    );
  }
});

autoSwitch.addEventListener("change", async () => {
  const enabled = autoSwitch.checked;
  autoSwitch.disabled = true;

  try {
    await chrome.storage.sync.set({ autoTranslate: enabled });

    if (currentTab && isTranslatableUrl(currentTab.url)) {
      await chrome.runtime
        .sendMessage({
          action: "setAutoTranslate",
          tabId: currentTab.id,
          enabled,
        })
        .catch(() => {});
    }

    if (enabled && currentTab && isTranslatableUrl(currentTab.url)) {
      await translateCurrentPage();
    } else if (!enabled) {
      setStatus(
        "Auto-translate disabled. Existing text stays as it is.",
        "info",
      );
    } else {
      setStatus("Auto-translate enabled for new pages.", "info");
    }
  } catch (error) {
    autoSwitch.checked = false;
    setStatus(
      (error && error.message) || "Could not change auto-translate.",
      "error",
    );
  } finally {
    autoSwitch.disabled = false;
  }
});

translateButton.addEventListener("click", () => {
  translateCurrentPage();
});

restoreButton.addEventListener("click", () => {
  restoreCurrentPage();
});

chrome.runtime.onMessage.addListener((message) => {
  if (
    message &&
    message.action === "translateProgress" &&
    busyAction === "translate"
  ) {
    if (message.total) {
      setStatus(
        `Translating… ${message.completed} of ${message.total} phrases`,
        "info",
      );
    }
  }
});

init().catch((error) => {
  console.error("Page Translator: popup init failed", error);
  setStatus("Could not open this page translator.", "error");
});
