// ============================================
// Get Current Tab URL
// ============================================

let currentTabUrl = '';

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function initPopup() {
  try {
    const tab = await getCurrentTab();
    currentTabUrl = tab.url;
    
    const urlElement = document.getElementById('currentUrl');
    const errorElement = document.getElementById('errorMessage');
    const actionsElement = document.getElementById('actions');
    
    // Check if URL is valid
    if (!currentTabUrl || 
        currentTabUrl.startsWith('chrome://') || 
        currentTabUrl.startsWith('chrome-extension://') ||
        currentTabUrl.startsWith('about:') ||
        currentTabUrl === 'chrome://newtab/') {
      
      urlElement.textContent = 'Invalid page';
      errorElement.style.display = 'block';
      actionsElement.style.display = 'none';
      return;
    }
    
    // Display URL (truncate if too long)
    try {
      const urlObj = new URL(currentTabUrl);
      const displayUrl = urlObj.hostname + urlObj.pathname;
      urlElement.textContent = displayUrl.length > 50 
        ? displayUrl.substring(0, 50) + '...' 
        : displayUrl;
    } catch {
      urlElement.textContent = currentTabUrl.substring(0, 50) + '...';
    }
    
  } catch (error) {
    console.error('Error getting current tab:', error);
    document.getElementById('currentUrl').textContent = 'Error loading page';
    document.getElementById('errorMessage').style.display = 'block';
    document.getElementById('actions').style.display = 'none';
  }
}

// ============================================
// Button Click Handlers
// ============================================

function handleButtonClick(action) {
  if (!currentTabUrl) {
    alert('No valid URL found');
    return;
  }
  
  // Add loading state
  const container = document.querySelector('.container');
  container.classList.add('loading');
  
  // Send message to background script
  chrome.runtime.sendMessage({ 
    action: action, 
    url: currentTabUrl 
  }, () => {
    // Remove loading state after a short delay
    setTimeout(() => {
      container.classList.remove('loading');
      // Optional: close popup after action
      // window.close();
    }, 500);
  });
}

// ============================================
// Event Listeners
// ============================================

document.getElementById('btnBoth').addEventListener('click', () => {
  handleButtonClick('openBoth');
});

document.getElementById('btnTraffic').addEventListener('click', () => {
  handleButtonClick('openAhrefs');
});

document.getElementById('btnBacklinks').addEventListener('click', () => {
  handleButtonClick('openBacklinks');
});

// ============================================
// Initialize on Load
// ============================================

document.addEventListener('DOMContentLoaded', initPopup);