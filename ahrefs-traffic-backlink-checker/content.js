// ============================================
// Button Styles Configuration
// ============================================
const BUTTON_STYLES = {
  base: {
    fontSize: "13px",
    textDecoration: "none",
    fontWeight: "400",
    cursor: "pointer",
    padding: "2px 8px",
    border: "1px solid #dadce0",
    borderRadius: "4px",
    backgroundColor: "#fff",
    display: "inline-block",
    transition: "all 0.2s",
    verticalAlign: "middle",
    lineHeight: "normal",
    transform: "rotate(180deg) scaleX(-1)"
  },
  both: {
    color: "#1a73e8",  // Google blue
    fontWeight: "500"
  },
  traffic: {
    color: "#5f6368",  // Google gray
    marginLeft: "6px"
  },
  backlinks: {
    color: "#34a853",  // Google green
    marginLeft: "6px"
  }
};

// ============================================
// Utility Functions
// ============================================

/**
 * Create a styled button element
 * @param {string} text - Button text
 * @param {string} className - CSS class name
 * @param {string} action - Action to send to background script
 * @param {string} url - URL to check
 * @param {object} customStyles - Additional styles
 * @returns {HTMLElement} Button element
 */
function createButton(text, className, action, url, customStyles = {}) {
  const btn = document.createElement('a');
  btn.textContent = text;
  btn.className = className;
  btn.setAttribute('role', 'button');
  btn.setAttribute('tabindex', '0');
  
  // Apply styles
  Object.assign(btn.style, BUTTON_STYLES.base, customStyles);

  // Hover effect
  btn.addEventListener('mouseenter', () => {
    btn.style.backgroundColor = "#f8f9fa";
    btn.style.borderColor = customStyles.color || "#dadce0";
    btn.style.boxShadow = "0 1px 2px 0 rgba(60,64,67,0.3)";
  });

  btn.addEventListener('mouseleave', () => {
    btn.style.backgroundColor = "#fff";
    btn.style.borderColor = "#dadce0";
    btn.style.boxShadow = "none";
  });

  // Click handler
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Visual feedback
    btn.style.backgroundColor = "#e8f0fe";
    setTimeout(() => {
      btn.style.backgroundColor = "#fff";
    }, 200);
    
    // Send message to background script
    chrome.runtime.sendMessage({ action, url });
  });

  // Keyboard accessibility
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      btn.click();
    }
  });

  return btn;
}

/**
 * Check if URL is valid for checking
 * @param {string} url - URL to validate
 * @returns {boolean}
 */
function isValidUrl(url) {
  if (!url) return false;
  if (url.startsWith('javascript:')) return false;
  if (url.startsWith('#')) return false;
  if (url.startsWith('about:')) return false;
  
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// Main Function
// ============================================

/**
 * Add Ahrefs buttons to Google search results
 */
function addAhrefsButtons() {
  // Find all search result titles (h3 elements inside links)
  const results = document.querySelectorAll('a h3');
  
  results.forEach(h3 => {
    const parentLink = h3.closest('a');
    
    // Skip if already processed or no valid link
    if (!parentLink || parentLink.parentElement.querySelector('.ahrefs-btn-container')) {
      return;
    }

    const url = parentLink.href;
    
    // Skip invalid URLs
    if (!isValidUrl(url)) {
      return;
    }

    // Create container for buttons
    const container = document.createElement('span');
    container.className = 'ahrefs-btn-container';
    container.style.marginLeft = "10px";
    container.style.display = "inline";
    container.style.whiteSpace = "nowrap";
    container.style.verticalAlign = "middle";

    // Create all three buttons
    const btnBoth = createButton(
      "Both",
      "ahrefs-both-btn",
      "openBoth",
      url,
      BUTTON_STYLES.both
    );

    const btnTraffic = createButton(
      "Traffic",
      "ahrefs-traffic-btn",
      "openAhrefs",
      url,
      BUTTON_STYLES.traffic
    );

    const btnBacklinks = createButton(
      "Backlinks",
      "ahrefs-backlinks-btn",
      "openBacklinks",
      url,
      BUTTON_STYLES.backlinks
    );

    // Add buttons to container
    container.appendChild(btnBoth);
    container.appendChild(btnTraffic);
    container.appendChild(btnBacklinks);

    // Insert container after the h3 element
    h3.insertAdjacentElement('afterend', container);
  });
}

// ============================================
// Initialization
// ============================================

// Run on initial page load
addAhrefsButtons();

// Observe DOM changes for dynamically loaded results
const observer = new MutationObserver((mutations) => {
  // Debounce to avoid excessive calls during rapid DOM changes
  clearTimeout(observer.timeoutId);
  observer.timeoutId = setTimeout(() => {
    addAhrefsButtons();
  }, 100);
});

// Start observing
observer.observe(document.body, { 
  childList: true, 
  subtree: true 
});

// Log initialization
console.log('✓ Ahrefs SEO Quick Checker extension loaded');