importScripts('logic.js');

const L = globalThis.PriceScoutLogic;
const KEY = 'pricescout';
const CHECK_ALARM = 'psc-check';

const DEFAULTS = { enabled: true, checkMinutes: 15, target: null };

async function readStore() {
  const data = await chrome.storage.local.get(KEY);
  return data[KEY] || {
    settings: Object.assign({}, DEFAULTS),
    product: null,
    lastResults: null,
    lastCheckedAt: null,
    lastNotified: null
  };
}

function normalize(store) {
  const base = {
    settings: Object.assign({}, DEFAULTS),
    product: null,
    lastResults: null,
    lastCheckedAt: null,
    lastNotified: null
  };
  const merged = Object.assign(base, store || {});
  merged.settings = Object.assign({}, DEFAULTS, (store && store.settings) || {});
  return merged;
}

async function writeStore(store) {
  await chrome.storage.local.set({ [KEY]: store });
  return store;
}

async function armCheck() {
  const store = normalize(await readStore());
  try { await chrome.alarms.clear(CHECK_ALARM); } catch (err) { /* ignore */ }
  if (store.settings.enabled) {
    chrome.alarms.create(CHECK_ALARM, { periodInMinutes: Math.max(1, Number(store.settings.checkMinutes) || 15) });
  }
}

async function runCheck() {
  const store = normalize(await readStore());
  if (!store.settings.enabled || !store.product) return store;

  const results = L.createMockPrices(store.product, Date.now());
  store.lastResults = results;
  store.lastCheckedAt = Date.now();

  const best = results[0];
  const target = Number(store.settings.target);
  if (Number.isFinite(target) && best && best.price <= target) {
    const notified = store.lastNotified;
    if (!notified || best.price < notified.price) {
      chrome.notifications.create('pricescout-target', {
        type: 'basic',
        title: 'PriceScout',
        message: best.name + ' estimate is ' + best.price.toFixed(2) + ' ' + best.currency +
          ' (target ' + target.toFixed(2) + '). Demo data.'
      });
      store.lastNotified = { price: best.price, at: Date.now() };
    }
  }

  return writeStore(store);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CHECK_ALARM) runCheck();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'check-now') {
    runCheck().then((store) => sendResponse(store));
    return true;
  }
  if (message.type === 'settings-changed') {
    armCheck().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

chrome.runtime.onStartup.addListener(() => { armCheck(); });
chrome.runtime.onInstalled.addListener(() => { armCheck(); });
