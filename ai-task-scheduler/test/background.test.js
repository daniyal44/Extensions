const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');

const tick = () => new Promise((r) => setTimeout(r, 10));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(seed) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = seed || {};
  const alarms = new Map();
  const notifications = [];
  const messageListeners = [];
  const alarmListeners = [];

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    alarms: {
      getAll: () => Promise.resolve(Array.from(alarms.values())),
      create: (name, options) => { alarms.set(name, options); return Promise.resolve(); },
      clear: (name) => { alarms.delete(name); return Promise.resolve(); },
      onAlarm: { addListener: (fn) => alarmListeners.push(fn) }
    },
    notifications: {
      create: (id, options) => { notifications.push({ id, options }); return Promise.resolve(); }
    },
    runtime: {
      onMessage: { addListener: (fn) => messageListeners.push(fn) },
      onStartup: { addListener: () => {} },
      onInstalled: { addListener: () => {} }
    }
  };

  window.eval(backgroundSrc);
  return { window, store, alarms, notifications, messageListeners, alarmListeners };
}

function scheduleWith(taskBlock) {
  return {
    tasks: [],
    settings: {},
    schedule: {
      generatedAt: Date.now(),
      blocks: [
        taskBlock,
        { kind: 'break', taskId: null, title: 'Break', start: taskBlock.start + 1000, end: taskBlock.start + 2000 }
      ],
      unscheduled: [],
      warnings: []
    }
  };
}

const seedWith = (taskBlock) => ({ smartschedule: scheduleWith(taskBlock) });

test('background arms a future focus block and clears stale alarms', async () => {
  const start = Date.now() + 60000;
  const { store, alarms, messageListeners } = setup(seedWith({
    kind: 'task', taskId: 't1', title: 'Write report', start: start, end: start + 45 * 60000, priority: 2, deadline: null
  }));

  let response = null;
  messageListeners[0]({ type: 'schedule-changed' }, {}, (res) => { response = res; });
  assert.ok(await waitFor(() => alarms.has('ai-block:t1')));
  assert.equal(response.ok, true);
  assert.equal(alarms.get('ai-block:t1').when, start);
  assert.equal(store.smartschedule.schedule.blocks.length, 2);
});

test('background notifies when the focus block alarm fires', async () => {
  const start = Date.now() + 60000;
  const { alarms, notifications, messageListeners, alarmListeners } = setup(seedWith({
    kind: 'task', taskId: 't1', title: 'Write report', start: start, end: start + 45 * 60000, priority: 2, deadline: null
  }));

  messageListeners[0]({ type: 'schedule-changed' }, {}, () => {});
  assert.ok(await waitFor(() => alarms.has('ai-block:t1')));

  alarmListeners[0]({ name: 'ai-block:t1' });
  assert.ok(await waitFor(() => notifications.length === 1));
  assert.equal(notifications[0].options.message, 'Focus block: Write report');
  assert.equal(notifications[0].options.title, 'SmartSchedule');
});

test('background does not arm alarms in the past', async () => {
  const start = Date.now() - 60000;
  const { alarms, messageListeners } = setup(seedWith({
    kind: 'task', taskId: 'old', title: 'Overdue block', start: start, end: start + 60000, priority: 2, deadline: null
  }));

  messageListeners[0]({ type: 'schedule-changed' }, {}, () => {});
  await tick();
  assert.equal(alarms.has('ai-block:old'), false);
});
