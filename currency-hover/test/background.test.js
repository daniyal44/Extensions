const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(initial, fetchImpl) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = initial || {};
  const listeners = { message: [] };

  window.fetch = fetchImpl;
  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    alarms: { create: () => {}, onAlarm: { addListener: () => {} } },
    runtime: {
      onMessage: { addListener: (fn) => listeners.message.push(fn) },
      onInstalled: { addListener: () => {} },
      onStartup: { addListener: () => {} }
    }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, listeners };
}

test('a successful refresh stores live rates with the API source', async () => {
  const { store, listeners } = setup({}, async () => ({
    ok: true,
    json: async () => ({ result: 'success', rates: { USD: 1, EUR: 0.9, INR: 83.5 } })
  }));

  let response = null;
  listeners.message[0]({ type: 'refresh-rates' }, {}, (res) => { response = res; });
  await tick(40);

  assert.equal(response.ok, true);
  assert.equal(response.count, 3);
  assert.equal(store.hoverconvert.rates.EUR, 0.9);
  assert.equal(store.hoverconvert.source, 'api');
  assert.ok(store.hoverconvert.updatedAt > 0);
});

test('a failed refresh keeps the old rates and reports an error', async () => {
  const { store, listeners } = setup(
    { hoverconvert: { homeCurrency: 'USD', rates: { USD: 1, EUR: 0.9 }, updatedAt: 1, source: 'api' } },
    async () => { throw new Error('HTTP 500'); }
  );

  let response = null;
  listeners.message[0]({ type: 'refresh-rates' }, {}, (res) => { response = res; });
  await tick(40);

  assert.equal(response.ok, false);
  assert.match(response.error, /HTTP 500/);
  assert.equal(store.hoverconvert.rates.EUR, 0.9);
  assert.equal(store.hoverconvert.source, 'api');
});
