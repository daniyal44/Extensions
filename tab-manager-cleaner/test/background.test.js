const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(tabs) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const listeners = { message: [] };
  const removed = [];

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    tabs: {
      query: () => Promise.resolve(tabs),
      remove: (ids) => { removed.push(ids); return Promise.resolve(); }
    },
    runtime: { onMessage: { addListener: (fn) => listeners.message.push(fn) } }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, listeners, removed };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('list-tabs maps tabs to id, title, url, active and windowId', async () => {
  const { listeners } = setup([
    { id: 1, title: 'One', url: 'https://a.com', active: true, windowId: 4 },
    { id: 2, title: 'Two', url: 'https://b.com', active: false, windowId: 4 }
  ]);

  const response = await ask(listeners, { type: 'list-tabs' });
  assert.equal(response.ok, true);
  assert.equal(response.tabs.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(response.tabs[0])), { id: 1, title: 'One', url: 'https://a.com', active: true, windowId: 4 });
  assert.equal(response.tabs[1].active, false);
});

test('close-tabs removes the given ids and reports the count', async () => {
  const { listeners, removed } = setup([]);
  const response = await ask(listeners, { type: 'close-tabs', ids: [1, 2] });

  assert.equal(response.ok, true);
  assert.equal(response.closed, 2);
  assert.deepEqual(removed[0], [1, 2]);
});

test('close-tabs rejects an empty id list', async () => {
  const { listeners } = setup([]);
  const response = await ask(listeners, { type: 'close-tabs', ids: [] });
  assert.equal(response.ok, false);
  assert.ok(response.error);
});
