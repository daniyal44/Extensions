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
  const store = seed || {};
  const notifications = [];
  const listeners = { message: [], alarm: [] };

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    alarms: {
      create: () => {},
      clear: () => Promise.resolve(true),
      onAlarm: { addListener: (fn) => listeners.alarm.push(fn) }
    },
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
  return { window, store, listeners, notifications };
}

function seedWith(target) {
  return {
    pricescout: {
      settings: { enabled: true, checkMinutes: 15, target: target },
      product: { title: 'Test Widget', price: 100, currency: 'USD', brand: '', model: '', url: '', site: '' },
      lastResults: null,
      lastCheckedAt: null,
      lastNotified: null
    }
  };
}

test('a check stores results and notifies when the target is met', async () => {
  const { store, listeners, notifications } = setup(seedWith(100000));

  let response = null;
  listeners.message[0]({ type: 'check-now' }, {}, (res) => { response = res; });
  await tick(60);

  assert.deepEqual(response.lastResults.map((r) => r.price).join(','),
    store.pricescout.lastResults.map((r) => r.price).join(','));
  assert.equal(store.pricescout.lastResults.length, 4);
  assert.ok(store.pricescout.lastResults[0].price <= 100000);
  assert.equal(notifications.length, 1);
  assert.ok(notifications[0].options.message.includes('target'));
});

test('a check without a product stores nothing and notifies nobody', async () => {
  const { store, listeners, notifications } = setup({
    pricescout: { settings: { enabled: true, checkMinutes: 15, target: 100000 }, product: null, lastResults: null, lastCheckedAt: null, lastNotified: null }
  });

  listeners.message[0]({ type: 'check-now' }, {}, () => {});
  await tick(60);

  assert.equal(store.pricescout.lastResults, null);
  assert.equal(store.pricescout.lastCheckedAt, null);
  assert.equal(notifications.length, 0);
});
