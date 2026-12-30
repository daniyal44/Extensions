const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'dashboard.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const dashboardSrc = fs.readFileSync(path.join(EXT, 'dashboard.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(initialTabs) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/dashboard.html' });
  const { window } = dom;
  const store = { tabs: initialTabs.slice() };

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        if (message.type === 'list-tabs') {
          return Promise.resolve({ ok: true, tabs: store.tabs.map((tab) => Object.assign({}, tab)) });
        }
        if (message.type === 'close-tabs') {
          store.tabs = store.tabs.filter((tab) => !message.ids.includes(tab.id));
          return Promise.resolve({ ok: true, closed: message.ids.length });
        }
        return Promise.resolve({ ok: false, error: 'unknown' });
      }
    }
  };

  window.eval(logicSrc);
  window.eval(dashboardSrc);
  return { window, store };
}

test('dashboard renders tabs, domains and a summary', async () => {
  const { window } = setup([
    { id: 1, title: 'Alpha', url: 'https://a.com/1', active: true, windowId: 1 },
    { id: 2, title: 'Beta', url: 'https://b.com/2', active: false, windowId: 1 },
    { id: 3, title: 'Gamma', url: 'https://b.com/3', active: false, windowId: 1 }
  ]);

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list tr').length === 3));
  assert.ok(window.document.getElementById('summary').textContent.includes('3 tabs'));
  assert.ok(window.document.querySelector('.domain').textContent === 'a.com');
  assert.ok(window.document.querySelector('.active-tag').textContent === 'active');
});

test('filter narrows the visible rows', async () => {
  const { window } = setup([
    { id: 1, title: 'Alpha news', url: 'https://a.com/', active: true, windowId: 1 },
    { id: 2, title: 'Beta', url: 'https://b.com/', active: false, windowId: 1 },
    { id: 3, title: 'Gamma news', url: 'https://c.com/', active: false, windowId: 1 }
  ]);

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list tr').length === 3));

  const filter = window.document.getElementById('filter');
  filter.value = 'news';
  filter.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list tr').length === 2));
});

test('closing a row removes it and reloads the list', async () => {
  const { window } = setup([
    { id: 1, title: 'Alpha', url: 'https://a.com/', active: true, windowId: 1 },
    { id: 2, title: 'Beta', url: 'https://b.com/', active: false, windowId: 1 },
    { id: 3, title: 'Gamma', url: 'https://c.com/', active: false, windowId: 1 }
  ]);

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list tr').length === 3));

  window.document.querySelector('#list tr button.close-row').click();

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list tr').length === 2));
  assert.ok(window.document.getElementById('status').textContent.includes('2 shown'));
});
