const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

function setup(seed, url) {
  const dom = new JSDOM('<!doctype html><html><body><p>page</p></body></html>', {
    runScripts: 'outside-only',
    url: url || 'https://example.com/page',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const store = seed || {};
  const messages = [];
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    runtime: { onMessage: { addListener: (fn) => messages.push(fn) } }
  };
  window.eval(logicSrc);
  window.eval(contentSrc);
  return { window, store, messages };
}

const shadow = (window) => window.document.querySelector('div[data-quicknotes]').shadowRoot;

test('content script injects a handle and toggles the panel', async () => {
  const { window } = setup();
  await tick();
  const host = window.document.querySelector('div[data-quicknotes]');
  assert.ok(host, 'host element should exist');
  const r = shadow(window);
  assert.ok(r.querySelector('.qn-handle'));
  assert.ok(r.querySelector('#qn-notes'));
  assert.equal(host.getAttribute('data-open'), 'false');

  r.querySelector('.qn-handle').click();
  assert.equal(host.getAttribute('data-open'), 'true');
  assert.equal(r.querySelector('.qn-handle').getAttribute('aria-expanded'), 'true');

  r.querySelector('[data-act="close"]').click();
  assert.equal(host.getAttribute('data-open'), 'false');
});

test('adds a to-do through the form and persists it', async () => {
  const { window, store } = setup();
  await tick();
  const r = shadow(window);
  r.querySelector('#qn-todo-input').value = 'Buy milk';
  r.querySelector('#qn-add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick(60);

  assert.equal(r.querySelectorAll('.qn-item').length, 1);
  assert.ok(r.querySelector('.qn-text').textContent.includes('Buy milk'));
  const saved = store.quicknotes.domains['example.com'].todos;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].text, 'Buy milk');
  assert.equal(r.querySelector('#qn-footer').textContent, '1 of 1 open');
});

test('restores todos, renders done state and clears completed items', async () => {
  const seed = {
    quicknotes: {
      domains: {
        'example.com': {
          notes: 'existing note',
          todos: [
            { id: 'a', text: 'One', done: false, createdAt: 1 },
            { id: 'b', text: 'Two', done: true, createdAt: 2 }
          ]
        }
      }
    }
  };
  const { window, store } = setup(seed);
  await tick();
  const r = shadow(window);

  assert.equal(r.querySelectorAll('.qn-item').length, 2);
  assert.ok(r.querySelector('.qn-item.is-done'));
  assert.equal(r.querySelector('#qn-footer').textContent, '1 of 2 open');
  assert.equal(r.querySelector('#qn-notes').value, 'existing note');

  r.querySelector('#qn-clear').click();
  await tick(60);
  assert.equal(r.querySelectorAll('.qn-item').length, 1);
  assert.equal(store.quicknotes.domains['example.com'].todos.length, 1);
  assert.equal(store.quicknotes.domains['example.com'].todos[0].text, 'One');
});

test('toggles a to-do and persists the new state', async () => {
  const { window, store } = setup();
  await tick();
  const r = shadow(window);
  r.querySelector('#qn-todo-input').value = 'Task one';
  r.querySelector('#qn-add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick(60);

  const checkbox = r.querySelector('.qn-item input[type="checkbox"]');
  checkbox.checked = true;
  checkbox.dispatchEvent(new window.Event('change', { bubbles: true }));
  await tick(60);

  assert.ok(r.querySelector('.qn-item').classList.contains('is-done'));
  assert.equal(store.quicknotes.domains['example.com'].todos[0].done, true);
});

test('saves notes after the debounce delay', async () => {
  const { window, store } = setup();
  await tick();
  const r = shadow(window);
  const textarea = r.querySelector('#qn-notes');
  textarea.value = 'Remember the leash';
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(r.querySelector('#qn-status').textContent, 'Not saved yet...');

  await tick(600);
  assert.equal(r.querySelector('#qn-status').textContent, 'Saved.');
  assert.equal(store.quicknotes.domains['example.com'].notes, 'Remember the leash');
});
