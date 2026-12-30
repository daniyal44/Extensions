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
  const store = initial || {};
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

test('ideas are generated and cached per channel', async () => {
  const { store, listeners } = setup({});
  const context = { channelKey: 'UCabc123', channelTitle: 'Cooking with Sam', videoTitles: ['Quick pasta'] };

  const first = await ask(listeners, { type: 'get-ideas', ...context });
  assert.equal(first.ok, true);
  assert.equal(first.cached, false);
  assert.equal(first.ideas.length, 5);
  assert.ok(store.shortidea.cache.UCabc123);

  const second = await ask(listeners, { type: 'get-ideas', ...context });
  assert.equal(second.cached, true);
  assert.deepEqual(second.ideas, first.ideas);
});

test('different channels get separate cache entries', async () => {
  const { store, listeners } = setup({});

  const first = await ask(listeners, { type: 'get-ideas', channelKey: 'UCone', channelTitle: 'One', videoTitles: [], count: 3 });
  const second = await ask(listeners, { type: 'get-ideas', channelKey: 'Uctwo', channelTitle: 'Two', videoTitles: [], count: 3 });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.ok(store.shortidea.cache.UCone);
  assert.ok(store.shortidea.cache.Uctwo);
  assert.notDeepEqual(first.ideas[0].title, second.ideas[0].title);
});

test('a missing channel key returns an error', async () => {
  const { listeners } = setup({});
  const response = await ask(listeners, { type: 'get-ideas', channelKey: '' });
  assert.equal(response.ok, false);
  assert.ok(response.error);
});
