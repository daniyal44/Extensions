const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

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
  const store = seed || { tabkeeper: { tabs: {}, settings: { enabled: true, idleMinutes: 60, checkMinutes: 5, snoozeMinutes: 30, notify: true }, snoozed: {}, sessions: [] } };
  const listeners = { created: [], updated: [], activated: [], removed: [], alarm: [], message: [] };
  const notifications = [];
  const badges = [];

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    tabs: {
      onCreated: { addListener: (fn) => listeners.created.push(fn) },
      onUpdated: { addListener: (fn) => listeners.updated.push(fn) },
      onActivated: { addListener: (fn) => listeners.activated.push(fn) },
      onRemoved: { addListener: (fn) => listeners.removed.push(fn) },
      get: (id) => Promise.resolve(store.tabkeeper.tabs[id]),
      query: () => Promise.resolve(Object.keys(store.tabkeeper.tabs).map((k) => Object.assign({ id: Number(k) }, store.tabkeeper.tabs[k])))
    },
    alarms: {
      create: () => {},
      clear: () => Promise.resolve(true),
      onAlarm: { addListener: (fn) => listeners.alarm.push(fn) }
    },
    action: { setBadgeText: (options) => badges.push(options) },
    notifications: {
      create: (id, options) => { notifications.push({ id, options }); return Promise.resolve(); }
    },
    runtime: {
      onMessage: { addListener: (fn) => listeners.message.push(fn) },
      onStartup: { addListener: () => {} },
      onInstalled: { addListener: () => {} }
    }
  };

  window.eval(backgroundSrc);
  return { window, store, listeners, notifications, badges };
}

test('a new tab is recorded with the current time', async () => {
  const { store, listeners } = setup();
  const before = Date.now();

  listeners.created[0]({ id: 7, url: 'https://new.example', title: 'New', windowId: 1 });
  await tick(60);

  const tab = store.tabkeeper.tabs[7];
  assert.ok(tab);
  assert.equal(tab.url, 'https://new.example');
  assert.ok(tab.lastActive >= before);
});

test('a refresh marks old tabs idle and notifies once', async () => {
  const old = Date.now() - 2 * 3600000;
  const { store, listeners, notifications, badges } = setup({
    tabkeeper: {
      tabs: {
        1: { url: 'https://old.example', title: 'Old', lastActive: old },
        2: { url: 'https://new.example', title: 'New', lastActive: Date.now() - 60000 }
      },
      settings: { enabled: true, idleMinutes: 60, checkMinutes: 5, snoozeMinutes: 30, notify: true },
      snoozed: {},
      sessions: []
    }
  });

  let response = null;
  listeners.message[0]({ type: 'refresh' }, {}, (res) => { response = res; });
  await tick(60);

  assert.equal(store.tabkeeper.lastIdle.ids.join(','), '1');
  assert.equal(notifications.length, 1);
  assert.ok(notifications[0].options.message.includes('1 tab'));
  assert.equal(badges[badges.length - 1].text, '1');
  assert.deepEqual(response, store.tabkeeper);
});

test('snoozed tabs are excluded from idle checks', async () => {
  const old = Date.now() - 2 * 3600000;
  const { store, listeners, notifications } = setup({
    tabkeeper: {
      tabs: { 1: { url: 'https://old.example', title: 'Old', lastActive: old } },
      settings: { enabled: true, idleMinutes: 60, checkMinutes: 5, snoozeMinutes: 30, notify: true },
      snoozed: { 1: Date.now() + 3600000 },
      sessions: []
    }
  });

  listeners.message[0]({ type: 'refresh' }, {}, () => {});
  await tick(60);

  assert.equal(store.tabkeeper.lastIdle.ids.join(','), '');
  assert.equal(notifications.length, 0);
});
