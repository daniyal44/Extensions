const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup() {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = {};
  const listeners = { message: [] };

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    runtime: { onMessage: { addListener: (fn) => listeners.message.push(fn) } }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, listeners };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('save-reading stores the newest reading first', async () => {
  const { store, listeners } = setup();

  const first = await ask(listeners, { type: 'save-reading', title: 'First', url: 'https://a.com', excerpt: 'one' });
  const second = await ask(listeners, { type: 'save-reading', title: 'Second', url: 'https://b.com', excerpt: 'two' });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(store.reader.readings.length, 2);
  assert.equal(store.reader.readings[0].title, 'Second');
  assert.equal(store.reader.readings[1].excerpt, 'one');
  assert.ok(store.reader.readings[0].savedAt);
});

test('save-reading caps the history at 50 entries', async () => {
  const { store, listeners } = setup();

  for (let i = 0; i < 55; i += 1) {
    await ask(listeners, { type: 'save-reading', title: 'T' + i, url: 'https://x.com/' + i, excerpt: 'e' + i });
  }

  assert.equal(store.reader.readings.length, 50);
  assert.equal(store.reader.readings[0].title, 'T54');
  assert.equal(store.reader.readings[49].title, 'T5');
});
