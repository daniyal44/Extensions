importScripts('logic.js');

const L = globalThis.HoverConvertLogic;
const KEY = 'hoverconvert';
const API_URL = 'https://open.er-api.com/v6/latest/USD';
const ALARM = 'fx-daily';

async function readStore() {
  const data = await chrome.storage.local.get(KEY);
  const store = data[KEY] || {};
  return {
    homeCurrency: store.homeCurrency || 'USD',
    rates: store.rates || L.DEFAULT_RATES,
    updatedAt: store.updatedAt || null,
    source: store.source || 'default'
  };
}

async function writeStore(store) {
  await chrome.storage.local.set({ [KEY]: store });
  return store;
}

async function fetchRates() {
  const response = await fetch(API_URL);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const data = await response.json();
  if (!data || data.result !== 'success' || !data.rates) throw new Error('Unexpected response');

  const rates = {};
  for (const [code, value] of Object.entries(data.rates)) {
    if (Number.isFinite(value) && value > 0) rates[code] = value;
  }
  if (!rates.USD || rates.USD <= 0) rates.USD = 1;
  return rates;
}

async function updateRates() {
  const store = await readStore();
  const rates = await fetchRates();
  store.rates = rates;
  store.updatedAt = Date.now();
  store.source = 'api';
  return writeStore(store);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'refresh-rates') {
    updateRates()
      .then((store) => sendResponse({ ok: true, count: Object.keys(store.rates).length, updatedAt: store.updatedAt }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }
  return false;
});

chrome.alarms.create(ALARM, { periodInMinutes: 24 * 60 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) updateRates().catch(() => {});
});
chrome.runtime.onStartup.addListener(() => { updateRates().catch(() => {}); });
chrome.runtime.onInstalled.addListener(() => { updateRates().catch(() => {}); });
