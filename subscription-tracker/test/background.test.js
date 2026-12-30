const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(initial) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = initial || { subs: {}, settings: { defaultRemindDays: 0, currency: 'USD' } };
  const keyed = { subtrack: store };
  const alarms = { created: [], cleared: [] };
  const notifications = [];
  const listeners = { message: [], alarm: [] };

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: keyed[key] } : {}),
        set: (obj) => { Object.assign(keyed, obj); return Promise.resolve(); }
      }
    },
    alarms: {
      getAll: () => Promise.resolve(alarms.created.map((a) => ({ name: a.name }))),
      create: (name, options) => { alarms.created.push({ name, options }); return Promise.resolve(); },
      clear: (name) => { alarms.cleared.push(name); return Promise.resolve(true); },
      onAlarm: { addListener: (fn) => listeners.alarm.push(fn) }
    },
    notifications: {
      create: (id, options) => { notifications.push({ id, options }); return Promise.resolve(); }
    },
    runtime: {
      onMessage: { addListener: (fn) => listeners.message.push(fn) },
      onInstalled: { addListener: () => {} },
      onStartup: { addListener: () => {} }
    }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, alarms, notifications, listeners };
}

function seed() {
  const base = Date.now();
  return {
    subs: {
      a: { id: 'a', name: 'Netflix', amount: 15.49, currency: 'USD', interval: 'monthly', nextDue: base + 10 * 86400000, remindDaysBefore: 1, createdAt: base, updatedAt: base },
      b: { id: 'b', name: 'Gym', amount: 40, currency: 'USD', interval: 'yearly', nextDue: base + 30 * 86400000, remindDaysBefore: 0, createdAt: base, updatedAt: base }
    },
    settings: { defaultRemindDays: 0, currency: 'USD' }
  };
}

test('rescheduling creates one reminder alarm per subscription', async () => {
  const { store, alarms, listeners } = setup(seed());

  let response = null;
  listeners.message[0]({ type: 'reschedule' }, {}, (res) => { response = res; });
  await tick(40);

  assert.equal(response.ok, true);
  assert.equal(alarms.created.length, 2);

  const netflix = alarms.created.find((a) => a.name === 'due:a');
  assert.ok(netflix);
  const expected = store.subs.a.nextDue - store.subs.a.remindDaysBefore * 86400000;
  assert.ok(Math.abs(netflix.options.when - expected) < 5000);

  const gym = alarms.created.find((a) => a.name === 'due:b');
  assert.ok(Math.abs(gym.options.when - store.subs.b.nextDue) < 5000);
});

test('firing a due alarm sends one notification with name and amount', async () => {
  const { store, notifications, listeners } = setup(seed());

  listeners.alarm[0]({ name: 'due:a' });
  await tick(30);

  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].id, 'sub-a');
  assert.ok(notifications[0].options.message.includes('Netflix'));
  assert.ok(notifications[0].options.message.includes('15.49'));
  assert.equal(store.subs.a.name, 'Netflix');
});
