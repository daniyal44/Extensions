importScripts('logic.js');

const L = globalThis.ReaderModeLogic;
const KEY = 'reader';
const MAX_READINGS = 50;

async function saveReading(message) {
  const title = String(message.title || 'Untitled').slice(0, 500);
  const url = String(message.url || '');
  const excerptText = String(message.excerpt || '').slice(0, 2000);

  const data = await chrome.storage.local.get(KEY);
  const state = data[KEY] || {};
  const readings = Array.isArray(state.readings) ? state.readings : [];

  readings.unshift({
    title: title,
    url: url,
    excerpt: excerptText,
    savedAt: new Date().toISOString()
  });

  await chrome.storage.local.set({ [KEY]: { readings: readings.slice(0, MAX_READINGS) } });
  return { ok: true, saved: readings.length };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'save-reading') {
    saveReading(message)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  return false;
});
