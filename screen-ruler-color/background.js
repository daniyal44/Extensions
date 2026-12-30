importScripts('logic.js');

const L = globalThis.RulerColorLogic;
const KEY = 'ruler';
const MAX_COLORS = 20;

async function readState() {
  const data = await chrome.storage.local.get(KEY);
  const state = data[KEY] || {};
  return { colors: Array.isArray(state.colors) ? state.colors : [] };
}

async function saveColor(message) {
  const hex = L.normalizeHex(message.hex);
  if (!hex) return { ok: false, error: 'Invalid hex color.' };

  const state = await readState();
  if (state.colors[0] === hex) return { ok: true, colors: state.colors };

  state.colors.unshift(hex);
  state.colors = state.colors.slice(0, MAX_COLORS);
  await chrome.storage.local.set({ [KEY]: state });
  return { ok: true, colors: state.colors };
}

async function getColors() {
  const state = await readState();
  return { ok: true, colors: state.colors };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'save-color') {
    saveColor(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'get-colors') {
    getColors().then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  return false;
});
