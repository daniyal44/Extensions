// ============================================
// Configuration
// ============================================
const AHREFS_CONFIG = {
  loadDelay: 5000,        // Time to let the page/cookie banner load before injecting
  retryInterval: 500,     // How often to check for form elements
  maxRetries: 60,         // Maximum number of retry attempts (about 30 seconds)
  tabDelay: 600           // Delay between opening multiple tabs
};

// ============================================
// Utility Functions
// ============================================

/**
 * Inject script to fill form and submit
 * @param {number} tabId - Chrome tab ID
 * @param {string} url - URL to input into the form
 * @param {object} formConfig - Configuration for form elements
 * @returns {Promise}
 */
function injectFormFiller(tabId, url, formConfig) {
  return chrome.scripting.executeScript({
    target: { tabId },
    func: (inputUrl, config) => {
          const maxAttempts = config.maxRetries || 40;
          let attempts = 0;
          let cookieClickedAt = 0;

          const tryFill = setInterval(() => {
            attempts += 1;

            // Ahrefs shows a cookie consent banner on some regions. Accept it
            // once and give it a moment to disappear before filling the form.
            const accept = Array.from(document.querySelectorAll("button")).find(
              (btn) => /accept all/i.test(btn.textContent || "") && btn.offsetParent !== null,
            );
            if (accept && !cookieClickedAt) {
              cookieClickedAt = Date.now();
              accept.click();
              return;
            }
            if (cookieClickedAt && Date.now() - cookieClickedAt < 2500) return;

            const input = document.querySelector(config.inputSelector);
            const button = Array.from(document.querySelectorAll("button")).find(
              (btn) =>
                (btn.textContent || "").trim().toLowerCase() ===
                config.buttonText.toLowerCase(),
            );

            if (input && button) {
              input.focus();

              // React tracks the last value it saw, so assigning .value directly
              // can be ignored. Use the native setter before dispatching input/change.
              const valueProto =
                input instanceof HTMLTextAreaElement
                  ? HTMLTextAreaElement.prototype
                  : HTMLInputElement.prototype;
              const valueSetter = Object.getOwnPropertyDescriptor(
                valueProto,
                "value",
              )?.set;
              if (valueSetter) valueSetter.call(input, inputUrl);
              else input.value = inputUrl;

              ["input", "change"].forEach((eventType) => {
                input.dispatchEvent(new Event(eventType, { bubbles: true }));
              });

              setTimeout(() => {
                button.click();
                clearInterval(tryFill);
              }, 150);
            } else if (attempts >= maxAttempts) {
              clearInterval(tryFill);
              console.warn(`Ahrefs form elements not found after ${maxAttempts} attempts`);
            }
          }, config.retryInterval || 500);
        },
    args: [url, formConfig]
  });
}

/**
 * Create a new tab and inject form filler script
 * @param {string} url - URL to open
 * @param {string} targetUrl - URL to fill in the form
 * @param {object} formConfig - Form configuration
 * @param {boolean} active - Whether to make the tab active
 * @returns {Promise<Tab>}
 */
function createAndFillTab(url, targetUrl, formConfig, active = false) {
  return new Promise((resolve) => {
    chrome.tabs.create({ url, active }, (tab) => {
      if (chrome.runtime.lastError || !tab || !tab.id) {
        resolve({
          ok: false,
          error:
            chrome.runtime.lastError?.message ||
            "Could not open the Ahrefs tab."
        });
        return;
      }

      setTimeout(() => {
        injectFormFiller(tab.id, targetUrl, formConfig)
          .then(() => resolve({ ok: true, tabId: tab.id }))
          .catch((error) => {
            console.error("Script injection failed:", error);
            resolve({
              ok: false,
              error: error.message || "Could not open Ahrefs."
            });
          });
      }, AHREFS_CONFIG.loadDelay);
    });
  });
}

// ============================================
// Form Configurations
// ============================================
const FORM_CONFIGS = {
  traffic: {
    inputSelector: 'input[placeholder="Enter domain or URL"]',
    buttonText: "Check traffic",
    retryInterval: AHREFS_CONFIG.retryInterval,
    maxRetries: AHREFS_CONFIG.maxRetries
  },
  backlinks: {
    inputSelector: 'input[placeholder="Enter domain or URL"]',
    buttonText: "Check backlinks",
    retryInterval: AHREFS_CONFIG.retryInterval,
    maxRetries: AHREFS_CONFIG.maxRetries
  }
};

// ============================================
// Message Handler
// ============================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { action, url: targetUrl } = message || {};

  if (!targetUrl) {
    sendResponse({ ok: false, error: "No URL provided in message." });
    return false;
  }

  console.log(`Action: ${action}, URL: ${targetUrl}`);

  const trafficPage = "https://ahrefs.com/traffic-checker/";
  const backlinksPage = "https://ahrefs.com/backlink-checker";

  const run = (openTraffic, openBacklinks) => {
    const tasks = [];

    if (openTraffic) {
      tasks.push(
        createAndFillTab(trafficPage, targetUrl, FORM_CONFIGS.traffic, false)
      );
    }

    if (openBacklinks) {
      tasks.push(
        new Promise((resolve) => {
          setTimeout(() => {
            createAndFillTab(backlinksPage, targetUrl, FORM_CONFIGS.backlinks, false)
              .then(resolve, resolve);
          }, AHREFS_CONFIG.tabDelay);
        })
      );
    }

    return Promise.all(tasks);
  };

  let tasks;
  switch (action) {
    case "openAhrefs":
      tasks = run(true, false);
      break;
    case "openBacklinks":
      tasks = run(false, true);
      break;
    case "openBoth":
      tasks = run(true, true);
      break;
    default:
      sendResponse({ ok: false, error: "Unknown action." });
      return false;
  }

  tasks
    .then((results) => {
      const ok = results.every((result) => result && result.ok);
      sendResponse({
        ok,
        results,
        error: ok
          ? undefined
          : results.find((result) => result && !result.ok)?.error,
      });
    })
    .catch((error) => {
      sendResponse({ ok: false, error: error.message || "Could not open Ahrefs." });
    });

  return true;
});