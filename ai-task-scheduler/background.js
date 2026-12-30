"use strict";

// SmartSchedule background: arms one alarm per focus block and notifies when it starts.

const STORAGE_KEY = 'smartschedule';
const BLOCK_PREFIX = 'ai-block:';
const SYNC_ALARM = 'ai-sync';

async function readStore() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || { tasks: [], settings: {}, schedule: null };
}

async function arm() {
  const store = await readStore();
  const blocks = (store.schedule && store.schedule.blocks) || [];
  const alarms = await chrome.alarms.getAll();
  await Promise.all(alarms.filter((a) => a.name.startsWith(BLOCK_PREFIX)).map((a) => chrome.alarms.clear(a.name)));
  const now = Date.now();
  for (const block of blocks) {
    if (block.kind !== 'task') continue;
    if (block.start > now) await chrome.alarms.create(BLOCK_PREFIX + block.taskId, { when: block.start });
  }
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (!alarm.name.startsWith(BLOCK_PREFIX)) return;
  const taskId = alarm.name.slice(BLOCK_PREFIX.length);
  readStore().then((store) => {
    const block = ((store.schedule && store.schedule.blocks) || []).find((b) => b.taskId === taskId);
    if (!block) return;
    chrome.notifications.create('ai-notification:' + taskId, {
      type: 'basic',
      title: 'SmartSchedule',
      message: 'Focus block: ' + block.title
    });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'schedule-changed') {
    arm().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

chrome.runtime.onStartup.addListener(() => { arm(); });

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(SYNC_ALARM, { periodInMinutes: 12 * 60 });
  arm();
});
