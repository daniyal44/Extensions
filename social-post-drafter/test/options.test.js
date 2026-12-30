const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'options.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const optionsSrc = fs.readFileSync(path.join(EXT, 'options.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(initial) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/options.html' });
  const { window } = dom;
  const store = initial || {};

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'postgenie' ? { postgenie: store } : {}),
        set: (obj) => { if (obj.postgenie) Object.assign(store, obj.postgenie); return Promise.resolve(); }
      }
    }
  };

  window.eval(logicSrc);
  window.eval(optionsSrc);
  return { window, store };
}

test('saving settings stores the key, endpoint, model and mode', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('api-key').value = 'sk-test';
  window.document.getElementById('model').value = 'gpt-4.1-mini';
  window.document.getElementById('mode').value = 'shorten';
  window.document.getElementById('save').click();

  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('AI mode')));
  assert.equal(store.apiKey, 'sk-test');
  assert.equal(store.model, 'gpt-4.1-mini');
  assert.equal(store.defaultMode, 'shorten');
  assert.ok(window.document.getElementById('status').textContent.includes('AI mode'));
});

test('clearing the key falls back to demo mode', async () => {
  const { window, store } = setup({ apiKey: 'sk-test', endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', defaultMode: 'rephrase' });
  await tick();

  window.document.getElementById('clear').click();
  assert.ok(await waitFor(() => store.apiKey === ''));
  assert.ok(window.document.getElementById('status').textContent.includes('Demo mode'));
});
