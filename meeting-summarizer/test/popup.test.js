const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'popup.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const popupSrc = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');

const tick = () => new Promise((r) => setTimeout(r, 10));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

const TRANSCRIPT = [
  'Q3 planning meeting',
  'We need to finalize the budget by Friday.',
  'The launch is on 5 March.',
  'Sarah will send the draft.',
  'Everything else is on track.'
].join('\n');

function setup(seed) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = seed || {};
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    }
  };
  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('popup loads with an empty history', async () => {
  const { window } = setup();
  await tick();
  assert.equal(window.document.querySelectorAll('#history-list li').length, 0);
  assert.equal(window.document.getElementById('history-empty').hidden, false);
});

test('popup summarizes a transcript and saves it to history', async () => {
  const { window, store } = setup();
  window.document.getElementById('transcript').value = TRANSCRIPT;
  window.document.getElementById('summarize-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));

  assert.ok(await waitFor(() => !window.document.getElementById('output-section').hidden));
  assert.ok(window.document.getElementById('summary').textContent.length > 0);
  assert.ok(window.document.querySelectorAll('#key-points li').length >= 1);
  assert.ok(window.document.querySelectorAll('#action-items li').length >= 2);

  const saved = store.meetsummarizer.history;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].actionItems.length, 2);
});

test('popup shows an error for empty input', async () => {
  const { window, store } = setup();
  window.document.getElementById('summarize-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();
  assert.match(window.document.getElementById('status').textContent, /Paste a transcript/);
  assert.equal(window.document.getElementById('output-section').hidden, true);
  assert.equal(store.meetsummarizer, undefined);
});

test('popup restores a history item when clicked', async () => {
  const { window, store } = setup();
  window.document.getElementById('transcript').value = TRANSCRIPT;
  window.document.getElementById('summarize-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  assert.ok(await waitFor(() => store.meetsummarizer && store.meetsummarizer.history.length === 1));

  window.document.getElementById('transcript').value = 'Different text.';
  assert.ok(await waitFor(() => Boolean(window.document.querySelector('#history-list li'))));
  window.document.querySelector('#history-list li').click();
  await tick();

  assert.equal(window.document.getElementById('transcript').value, TRANSCRIPT);
  assert.ok(window.document.getElementById('summary').textContent.length > 0);
});

test('popup clear resets the output', async () => {
  const { window } = setup();
  window.document.getElementById('transcript').value = TRANSCRIPT;
  window.document.getElementById('summarize-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  assert.ok(await waitFor(() => !window.document.getElementById('output-section').hidden));

  window.document.getElementById('clear').click();
  assert.equal(window.document.getElementById('transcript').value, '');
  assert.equal(window.document.getElementById('output-section').hidden, true);
});
