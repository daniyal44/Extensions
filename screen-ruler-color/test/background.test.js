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
  const store = { ruler: initial || { colors: [] } };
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

test('save-color stores newest first and caps the history', async () => {
  const { store, listeners } = setup();

  for (const hex of ['#111111', '#222222', '#333333']) {
    const response = await ask(listeners, { type: 'save-color', hex: hex });
    assert.equal(response.ok, true);
  }

  assert.deepEqual(store.ruler.colors.slice(0, 3), ['#333333', '#222222', '#111111']);

  for (let i = 0; i < 25; i += 1) {
    await ask(listeners, { type: 'save-color', hex: '#' + i.toString(16).padStart(6, '0') });
  }
  assert.equal(store.ruler.colors.length, 20);
});

test('get-colors returns the list and duplicate consecutive colors are ignored', async () => {
  const { store, listeners } = setup();

  await ask(listeners, { type: 'save-color', hex: '#abcdef' });
  const again = await ask(listeners, { type: 'save-color', hex: '#ABCDEF' });
  assert.equal(again.ok, true);
  assert.equal(again.colors.length, 1);

  const list = await ask(listeners, { type: 'get-colors' });
  assert.deepEqual(list.colors, ['#abcdef']);
  assert.equal(store.ruler.colors.length, 1);
});

test('invalid hex is rejected', async () => {
  const { listeners } = setup();
  const response = await ask(listeners, { type: 'save-color', hex: 'nope' });
  assert.equal(response.ok, false);
  assert.ok(response.error);
});
