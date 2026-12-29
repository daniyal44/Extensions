// ============================================
// Configuration
// ============================================
const AHREFS_CONFIG = {
  loadDelay: 2000,        // Time to wait for page to load before injecting
  retryInterval: 500,     // How often to check for form elements
  maxRetries: 20,         // Maximum number of retry attempts
  tabDelay: 300          // Delay between opening multiple tabs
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
      let attempts = 0;
      const maxAttempts = config.maxRetries;
      
      const tryFill = setInterval(() => {
        attempts++;
        const input = document.querySelector(config.inputSelector);
        const button = [...document.querySelectorAll("button")]
          .find(btn => btn.textContent.includes(config.buttonText));

        if (input && button) {
          // Set the input value
          input.value = inputUrl;
          
          // Trigger multiple events for better React compatibility
          ['input', 'change'].forEach(eventType => {
            const event = new Event(eventType, { bubbles: true });
            input.dispatchEvent(event);
          });
          
          // Small delay before clicking to ensure React state updates
          setTimeout(() => button.click(), 100);
          clearInterval(tryFill);
          
          console.log(`✓ Successfully filled form with: ${inputUrl}`);
        } else if (attempts >= maxAttempts) {
          console.warn(`✗ Form elements not found after ${maxAttempts} attempts`);
          clearInterval(tryFill);
        }
      }, config.retryInterval);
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
      // Wait for page to load before injecting
      setTimeout(() => {
        injectFormFiller(tab.id, targetUrl, formConfig)
          .then(() => resolve(tab))
          .catch(err => {
            console.error('Script injection failed:', err);
            resolve(tab);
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
  const { action, url: targetUrl } = message;

  if (!targetUrl) {
    console.error('No URL provided in message');
    return;
  }

  console.log(`Action: ${action}, URL: ${targetUrl}`);

  switch (action) {
    case "openAhrefs":
      // Open traffic checker only
      createAndFillTab(
        "https://ahrefs.com/traffic-checker/",
        targetUrl,
        FORM_CONFIGS.traffic,
        false
      );
      break;

    case "openBacklinks":
      // Open backlinks checker only
      createAndFillTab(
        "https://ahrefs.com/backlink-checker",
        targetUrl,
        FORM_CONFIGS.backlinks,
        false
      );
      break;

    case "openBoth":
      // Open both tabs with staggered timing to prevent overload
      createAndFillTab(
        "https://ahrefs.com/traffic-checker/",
        targetUrl,
        FORM_CONFIGS.traffic,
        false
      ).then(() => {
        // Open second tab after a short delay
        setTimeout(() => {
          createAndFillTab(
            "https://ahrefs.com/backlink-checker",
            targetUrl,
            FORM_CONFIGS.backlinks,
            false
          );
        }, AHREFS_CONFIG.tabDelay);
      });
      break;

    default:
      console.warn('Unknown action:', action);
  }

  // Return true to indicate async response (even though we don't use sendResponse)
  return true;
});