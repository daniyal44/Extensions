'use strict';

// PageNotes background: the toolbar icon toggles the panel in the active tab.

chrome.action.onClicked.addListener((tab) => {
  if (!tab || typeof tab.id !== 'number') return;
  chrome.tabs.sendMessage(tab.id, { type: 'toggle' }).catch(() => {});
});
