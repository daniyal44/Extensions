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
    runtime: { onMessage: { addListener: (fn) => listeners.message.push(fn) } }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, listeners, fetchCalls };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('without a key the background produces a local summary', async () => {
  const { store, listeners } = setup({});
  const response = await ask(listeners, { type: 'summarize', text: 'Hello team. Please send the file by Friday.', mode: 'bullets', maxSentences: 2 });
  assert.equal(response.ok, true);
  assert.equal(response.demo, true);
  assert.ok(response.summary.length > 0);
  assert.ok(store.threadpeek === undefined);
});

test('with a key it calls the endpoint and returns model output', async () => {
  let captured = null;
  const { listeners, fetchCalls } = setup(
    { threadpeek: { apiKey: 'sk-test', endpoint: 'https://api.example.com/v1/chat', model: 'test-model' } },
    async (url, init) => {
      captured = { url, init };
      fetchCalls.push(1);
      return { ok: true, json: async () => ({ choices: [{ message: { content: 'AI summary text' } }] }) };
    }
  );

  const response = await ask(listeners, { type: 'summarize', text: 'Thread text here', mode: 'short', maxSentences: 2 });
  assert.equal(response.ok, true);
  assert.equal(response.demo, false);
  assert.equal(response.summary, 'AI summary text');
  assert.equal(captured.url, 'https://api.example.com/v1/chat');
  assert.equal(captured.init.headers.Authorization, 'Bearer sk-test');
  assert.ok(captured.init.body.includes('short'));
});

test('an API error surfaces as a failed response', async () => {
  const { listeners } = setup({ threadpeek: { apiKey: 'sk-test', endpoint: 'https://api.example.com/v1/chat', model: 'm' } }, async () => {
    throw new Error('network down');
  });

  const response = await ask(listeners, { type: 'summarize', text: 'Thread text', mode: 'bullets', maxSentences: 2 });
  assert.equal(response.ok, false);
  assert.match(response.error, /network down/);
});
