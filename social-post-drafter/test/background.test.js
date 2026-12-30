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
  const fetchCalls = [];

  window.fetch = fetchImpl;
  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    action: { onClicked: { addListener: () => {} } },
    runtime: {
      onMessage: { addListener: (fn) => listeners.message.push(fn) },
      openOptionsPage: () => {}
    }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, listeners, fetchCalls };
}

test('without an API key the background uses the demo engine', async () => {
  const { store, listeners } = setup({});
  let response = null;
  listeners.message[0]({ type: 'enhance', text: 'Launching our new app today', mode: 'hashtags' }, {}, (res) => { response = res; });
  await tick(30);

  assert.equal(response.ok, true);
  assert.equal(response.demo, true);
  assert.ok(response.text.includes('#'));
  assert.equal(store.postgenie, undefined);
});

test('with an API key it calls the endpoint and returns model output', async () => {
  let captured = null;
  const { store, listeners } = setup({ postgenie: { apiKey: 'sk-test', endpoint: 'https://api.example.com/v1/chat', model: 'test-model', defaultMode: 'formal' } }, async (url, init) => {
    captured = { url, init };
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'AI rewritten post' } }] })
    };
  });

  let response = null;
  listeners.message[0]({ type: 'enhance', text: 'Hello world', mode: 'formal' }, {}, (res) => { response = res; });
  await tick(30);

  assert.equal(response.ok, true);
  assert.equal(response.demo, false);
  assert.equal(response.text, 'AI rewritten post');
  assert.equal(captured.url, 'https://api.example.com/v1/chat');
  assert.equal(captured.init.headers.Authorization, 'Bearer sk-test');
  assert.ok(captured.init.body.includes('formal'));
});

test('an API error surfaces as a failed response', async () => {
  const { listeners } = setup({ postgenie: { apiKey: 'sk-test', endpoint: 'https://api.example.com/v1/chat', model: 'm' } }, async () => {
    throw new Error('network down');
  });

  let response = null;
  listeners.message[0]({ type: 'enhance', text: 'Hello', mode: 'rephrase' }, {}, (res) => { response = res; });
  await tick(30);

  assert.equal(response.ok, false);
  assert.match(response.error, /network down/);
});
