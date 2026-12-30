importScripts('logic.js');

const L = globalThis.TabSweepLogic;

async function listTabs() {
  const tabs = await chrome.tabs.query({});
  return {
    ok: true,
    tabs: (tabs || []).map((tab) => ({
      id: tab.id,
      title: tab.title || '',
      url: tab.url || '',
      active: Boolean(tab.active),
      windowId: tab.windowId
    }))
  };
}

async function closeTabs(message) {
  const ids = (message.ids || []).filter((id) => typeof id === 'number' || typeof id === 'string');
  if (!ids.length) return { ok: false, error: 'No tabs selected.' };

  await chrome.tabs.remove(ids);
  return { ok: true, closed: ids.length };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'list-tabs') {
    listTabs().then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'close-tabs') {
    closeTabs(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  return false;
});
