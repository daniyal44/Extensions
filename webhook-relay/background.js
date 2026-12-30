importScripts('logic.js');

const L = globalThis.WebhookRelayLogic;
const KEY = 'hookrelay';
const MAX_EVENTS = 200;

async function readState() {
  const data = await chrome.storage.local.get(KEY);
  const state = data[KEY] || {};
  return { events: Array.isArray(state.events) ? state.events : [] };
}

async function writeState(events) {
  await chrome.storage.local.set({ [KEY]: { events: events.slice(0, MAX_EVENTS) } });
}

async function logEvent(message) {
  const state = await readState();
  const event = L.buildEvent(message);
  state.events.unshift(event);
  await writeState(state.events);
  return { ok: true, event: event, count: state.events.length };
}

async function listEvents() {
  const state = await readState();
  return { ok: true, events: L.sortEvents(state.events), count: state.events.length };
}

async function replayEvent(message) {
  const result = L.replayEvent(message.event);
  if (!result.ok) return result;
  return { ok: true, replay: result };
}

async function deleteEvents(message) {
  const state = await readState();
  const ids = new Set(message.ids || []);
  const events = state.events.filter((event) => !ids.has(event.id));
  await writeState(events);
  return { ok: true, events: events, count: events.length };
}

async function clearEvents() {
  await writeState([]);
  return { ok: true, events: [], count: 0 };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'log-event') {
    logEvent(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  if (message.type === 'list-events') {
    listEvents().then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  if (message.type === 'replay-event') {
    replayEvent(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  if (message.type === 'delete-events') {
    deleteEvents(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  if (message.type === 'clear-events') {
    clearEvents().then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});
