'use strict';

// TabKeeper background: tracks tabs, runs idle checks and reminds the user.

const STORAGE_KEY = 'tabkeeper';
const CHECK_ALARM = 'tk-check';

const DEFAULTS = {
  enabled: true,
  idleMinutes: 60,
  checkMinutes: 5,
  snoozeMinutes: 30,
  notify: true
};

async function readStore() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const store = data[STORAGE_KEY];
  return store || {
    tabs: {},
    settings: Object.assign({}, DEFAULTS),
    snoozed: {},
    sessions: []
  };
}

async function writeStore(store) {
  await chrome.storage.local.set({ [STORAGE_KEY]: store });
  return store;
}

function normalize(store) {
  return Object.assign({ tabs: {}, settings: Object.assign({}, DEFAULTS), snoozed: {}, sessions: [] }, store || {});
}

async function recordTab(tab) {
  if (!tab || typeof tab.id !== 'number') return;
  const store = normalize(await readStore());
  store.tabs[tab.id] = {
    url: tab.url || '',
    title: tab.title || '',
    windowId: tab.windowId,
    lastActive: Date.now()
  };
  await writeStore(store);
}

async function forgetTab(tabId) {
  const store = normalize(await readStore());
  delete store.tabs[tabId];
  delete store.snoozed[tabId];
  await writeStore(store);
}

async function syncTabs() {
  const tabs = await chrome.tabs.query({});
  const store = normalize(await readStore());
  const now = Date.now();
  for (const tab of tabs) {
    if (typeof tab.id !== 'number') continue;
    const existing = store.tabs[tab.id];
    if (!existing) {
      store.tabs[tab.id] = {
        url: tab.url || '',
        title: tab.title || '',
        windowId: tab.windowId,
        lastActive: now
      };
    } else if (tab.active || tab.status === 'complete') {
      store.tabs[tab.id] = Object.assign({}, existing, {
        url: tab.url || existing.url,
        title: tab.title || existing.title,
        windowId: tab.windowId,
        lastActive: now
      });
    }
  }
  return writeStore(store);
}

async function armCheck() {
  const store = normalize(await readStore());
  const settings = Object.assign({}, DEFAULTS, store.settings || {});
  try { await chrome.alarms.clear(CHECK_ALARM); } catch (err) { /* ignore */ }
  if (settings.enabled) {
    chrome.alarms.create(CHECK_ALARM, { periodInMinutes: Math.max(1, Number(settings.checkMinutes) || 5) });
  }
}

async function checkIdle() {
  const store = normalize(await readStore());
  const settings = Object.assign({}, DEFAULTS, store.settings || {});
  const now = Date.now();

  if (!settings.enabled) {
    chrome.action.setBadgeText({ text: '' });
    return store;
  }

  const idle = Object.keys(store.tabs).map((key) => ({ id: Number(key), tab: store.tabs[key] })).filter((entry) => {
    const snoozeUntil = Number((store.snoozed || {})[entry.id] || 0);
    if (snoozeUntil > now) return false;
    return Boolean(entry.tab.url) && now - Number(entry.tab.lastActive || 0) >= settings.idleMinutes * 60000;
  });

  chrome.action.setBadgeText({ text: idle.length ? String(idle.length) : '' });

  if (idle.length && settings.notify) {
    chrome.notifications.create('tabkeeper-idle', {
      type: 'basic',
      title: 'TabKeeper',
      message: idle.length + ' tab' + (idle.length === 1 ? ' is' : 's are') + ' idle for a while.'
    });
  }

  store.lastIdle = { ids: idle.map((entry) => entry.id), checkedAt: now };
  return writeStore(store);
}

chrome.tabs.onCreated.addListener((tab) => { recordTab(tab); });
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' || changeInfo.url || changeInfo.title) recordTab(tab);
});
chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId).then(recordTab).catch(() => {});
});
chrome.tabs.onRemoved.addListener((tabId) => { forgetTab(tabId); });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CHECK_ALARM) checkIdle();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'sync-tabs') {
    syncTabs().then((store) => sendResponse(store));
    return true;
  }
  if (message.type === 'settings-changed') {
    armCheck().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message.type === 'refresh') {
    checkIdle().then((store) => sendResponse(store));
    return true;
  }
  return false;
});

chrome.runtime.onStartup.addListener(() => { armCheck(); });
chrome.runtime.onInstalled.addListener(() => { armCheck(); });
