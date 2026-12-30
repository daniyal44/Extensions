const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = 'E:/Extentions/project-manager-overlay';
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

const tick = () => new Promise((r) => setTimeout(r, 10));

function setup() {
  const dom = new JSDOM('<!doctype html><html><body><p>page</p></body></html>', {
    url: 'https://example.com/test',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const store = {};
  const sent = [];
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    runtime: { sendMessage: (msg) => { sent.push(msg); return Promise.resolve(); } }
  };
  window.eval(logicSrc);
  window.eval(contentSrc);
  return { dom, window, store, sent };
}

function shadow(window) {
  return window.document.querySelector('div[data-webtasker]').shadowRoot;
}

test('content script injects the floating button and panel', () => {
  const { window } = setup();
  const host = window.document.querySelector('div[data-webtasker]');
  assert.ok(host, 'host element should exist');
  const r = shadow(window);
  assert.ok(r.querySelector('.wt-fab'), 'fab should exist');
  assert.ok(r.querySelector('#wt-panel'), 'panel should exist');
  assert.ok(r.querySelector('#wt-title'), 'title input should exist');
});

test('adds a task through the form and persists it to chrome.storage', async () => {
  const { window, store, sent } = setup();
  const r = shadow(window);
  r.querySelector('.wt-fab').click();
  r.querySelector('#wt-title').value = 'Buy milk';
  r.querySelector('#wt-due').value = '2030-01-02T09:30';
  r.querySelector('#wt-tags').value = 'shop, home';
  r.querySelector('.wt-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();

  const rows = r.querySelectorAll('.wt-list .wt-row');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].querySelector('.wt-text').textContent, 'Buy milk');
  assert.match(rows[0].querySelector('.wt-due').textContent, /Today|Tomorrow|Jan/);

  const saved = store.webtasker.tasksByDomain['example.com'];
  assert.equal(saved.length, 1);
  assert.equal(saved[0].title, 'Buy milk');
  assert.deepEqual(Array.from(saved[0].tags), ['shop', 'home']);
  assert.ok(saved[0].due);
  assert.equal(sent.some((m) => m.type === 'tasks-changed'), true);
});

test('rejects an empty title and keeps storage untouched', async () => {
  const { window, store } = setup();
  const r = shadow(window);
  r.querySelector('.wt-fab').click();
  r.querySelector('#wt-title').value = '   ';
  r.querySelector('.wt-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();
  assert.equal(r.querySelectorAll('.wt-list .wt-row').length, 0);
  assert.equal(r.querySelector('.wt-status').textContent, 'Task title is required.');
  assert.equal(store.webtasker, undefined);
});

test('toggle and delete update storage', async () => {
  const { window, store } = setup();
  const r = shadow(window);
  r.querySelector('.wt-fab').click();
  r.querySelector('#wt-title').value = 'Task one';
  r.querySelector('.wt-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();

  const checkbox = r.querySelector('.wt-check');
  checkbox.checked = true;
  checkbox.dispatchEvent(new window.Event('change', { bubbles: true }));
  await tick();
  assert.equal(store.webtasker.tasksByDomain['example.com'][0].done, true);
  assert.ok(r.querySelector('.wt-list .wt-row').className.includes('is-done'));

  r.querySelector('button[data-act="delete"]').click();
  await tick();
  assert.equal(r.querySelectorAll('.wt-list .wt-row').length, 0);
  assert.equal(store.webtasker.tasksByDomain['example.com'].length, 0);
});

test('re-renders tasks from storage after a reload', async () => {
  const { window, store } = setup();
  const r = shadow(window);
  r.querySelector('.wt-fab').click();
  r.querySelector('#wt-title').value = 'Persisted task';
  r.querySelector('.wt-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();

  // Simulate page reload: drop the host and re-run the content script.
  window.document.querySelector('div[data-webtasker]').remove();
  window.__webtaskerLoaded = false;
  window.eval(contentSrc);
  await tick();

  const r2 = shadow(window);
  assert.equal(r2.querySelectorAll('.wt-list .wt-row').length, 1);
  assert.equal(r2.querySelector('.wt-text').textContent, 'Persisted task');
});
