'use strict';

// WebTasker background: keeps one alarm per due task and notifies when it fires.

const STORAGE_KEY = 'webtasker';
const SYNC_ALARM = 'wt-sync';
const DUE_PREFIX = 'wt-due:';

async function readStore() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || { tasksByDomain: {} };
}

async function allTasks() {
  const store = await readStore();
  const tasks = [];
  for (const [domain, list] of Object.entries(store.tasksByDomain || {})) {
    for (const task of list) tasks.push({ ...task, domain });
  }
  return tasks;
}

async function writeTask(domain, task) {
  const store = await readStore();
  const list = (store.tasksByDomain[domain] || []).map((t) => (t.id === task.id ? task : t));
  store.tasksByDomain[domain] = list;
  await chrome.storage.local.set({ [STORAGE_KEY]: store });
}

async function clearDueAlarms() {
  const alarms = await chrome.alarms.getAll();
  await Promise.all(
    alarms.filter((a) => a.name.startsWith(DUE_PREFIX)).map((a) => chrome.alarms.clear(a.name))
  );
}

async function notify(task) {
  await chrome.notifications.create(`wt-notification:${task.id}`, {
    type: 'basic',
    title: 'WebTasker: task due',
    message: task.title
  });
  await writeTask(task.domain, { ...task, notifiedAt: Date.now() });
}

// Rebuild all due alarms from storage and catch up anything already overdue.
async function reconcile() {
  const tasks = await allTasks();
  const now = Date.now();
  await clearDueAlarms();
  for (const task of tasks) {
    if (!task.due) continue;
    const due = new Date(task.due).getTime();
    if (Number.isNaN(due)) continue;
    if (due <= now) {
      if (!task.notifiedAt) await notify(task);
      continue;
    }
    await chrome.alarms.create(DUE_PREFIX + task.id, { when: due });
  }
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) {
    reconcile();
    return;
  }
  if (!alarm.name.startsWith(DUE_PREFIX)) return;
  const id = alarm.name.slice(DUE_PREFIX.length);
  allTasks().then((tasks) => {
    const task = tasks.find((t) => t.id === id);
    if (task && !task.notifiedAt) return notify(task);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'tasks-changed') {
    reconcile().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

chrome.runtime.onStartup.addListener(() => { reconcile(); });

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(SYNC_ALARM, { periodInMinutes: 12 * 60 });
  reconcile();
});
