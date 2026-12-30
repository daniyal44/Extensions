importScripts('logic.js');

const L = globalThis.SubTrackLogic;
const KEY = 'subtrack';
const ALARM_PREFIX = 'due:';

async function readStore() {
  const data = await chrome.storage.local.get(KEY);
  const store = data[KEY] || {};
  return {
    subs: store.subs || {},
    settings: Object.assign({ defaultRemindDays: 0, currency: 'USD' }, store.settings || {})
  };
}

async function writeStore(store) {
  await chrome.storage.local.set({ [KEY]: store });
  return store;
}

async function clearDueAlarms() {
  const alarms = await chrome.alarms.getAll();
  for (const alarm of alarms) {
    if (alarm.name.indexOf(ALARM_PREFIX) === 0) await chrome.alarms.clear(alarm.name);
  }
}

async function ensureAlarms() {
  const store = await readStore();
  await clearDueAlarms();

  const now = Date.now();
  for (const sub of Object.values(store.subs)) {
    if (!sub || !sub.id) continue;
    const reminderAt = L.reminderTimestamp(sub);
    const when = reminderAt > now ? reminderAt : now + 60000;
    chrome.alarms.create(ALARM_PREFIX + sub.id, { when: when });
  }

  return store;
}

async function fireDueAlarm(alarmName) {
  const id = alarmName.slice(ALARM_PREFIX.length);
  const store = await readStore();
  const sub = store.subs[id];
  if (!sub) return;

  chrome.notifications.create('sub-' + id, {
    type: 'basic',
    title: 'SubTrack',
    message: sub.name + ' is due: ' + L.formatAmount(sub.amount, sub.currency) +
      ' · next due ' + new Date(sub.nextDue).toLocaleDateString()
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'reschedule') {
    ensureAlarms().then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }
  return false;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.indexOf(ALARM_PREFIX) === 0) fireDueAlarm(alarm.name);
});

chrome.runtime.onStartup.addListener(() => { ensureAlarms().catch(() => {}); });
chrome.runtime.onInstalled.addListener(() => { ensureAlarms().catch(() => {}); });
