const statusElement = document.getElementById("status");
const currentUrlElement = document.getElementById("currentUrl");
const errorElement = document.getElementById("errorMessage");
const actionsElement = document.getElementById("actions");

let currentTabUrl = "";
let busy = false;

const INVALID_PREFIXES = ["chrome://", "chrome-extension://", "about:"];

function setStatus(message, state = "info") {
  statusElement.textContent = message;
  statusElement.dataset.state = state;
}

function isInvalidUrl(url) {
  if (!url) return true;
  return INVALID_PREFIXES.some((prefix) => url.startsWith(prefix));
}

async function initPopup() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTabUrl = tab?.url || "";

    // Allow re-initializing after a previous invalid state.
    errorElement.style.display = "none";
    actionsElement.style.display = "";

    if (isInvalidUrl(currentTabUrl)) {
      currentUrlElement.textContent = "Invalid page";
      errorElement.style.display = "block";
      actionsElement.style.display = "none";
      setStatus("Open a normal webpage to check its SEO stats.", "error");
      return;
    }

    let displayUrl = currentTabUrl;
    try {
      const urlObj = new URL(currentTabUrl);
      displayUrl = urlObj.hostname + urlObj.pathname;
    } catch (_) {
      // Keep the full URL if it cannot be parsed.
    }

    if (displayUrl.length > 50) displayUrl = displayUrl.substring(0, 50) + "...";
    currentUrlElement.textContent = displayUrl;
    setStatus("Select a check to open Ahrefs.", "info");
  } catch (error) {
    console.error("Error getting current tab:", error);
    currentUrlElement.textContent = "Error loading page";
    errorElement.style.display = "block";
    actionsElement.style.display = "none";
    setStatus("Could not read the current tab.", "error");
  }
}

function handleButtonClick(action) {
  if (busy) return;

  if (!currentTabUrl || isInvalidUrl(currentTabUrl)) {
    setStatus("Open a normal webpage to check its SEO stats.", "error");
    return;
  }

  busy = true;
  document.querySelectorAll(".action-btn").forEach((button) => {
    button.disabled = true;
  });
  setStatus("Opening Ahrefs…", "info");

  chrome.runtime.sendMessage({ action, url: currentTabUrl }, (response) => {
    const error = chrome.runtime.lastError && chrome.runtime.lastError.message;
    busy = false;
    document.querySelectorAll(".action-btn").forEach((button) => {
      button.disabled = false;
    });

    if (error || !response || !response.ok) {
      setStatus(
        error ||
          (response && response.error) ||
          "Could not open Ahrefs. Try opening the page manually.",
        "error"
      );
      return;
    }

    setStatus("Opened in a new tab. The form is filling automatically.", "success");
  });
}

document.getElementById("btnBoth").addEventListener("click", () => {
  handleButtonClick("openBoth");
});

document.getElementById("btnTraffic").addEventListener("click", () => {
  handleButtonClick("openAhrefs");
});

document.getElementById("btnBacklinks").addEventListener("click", () => {
  handleButtonClick("openBacklinks");
});

document.addEventListener("DOMContentLoaded", initPopup);