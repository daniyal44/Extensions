const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'popup.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const popupSrc = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function dbWithOverrides(tabs, settings) {
  return {
    tabs: tabs || {
      1: { url: 'https://idle.example/a', title: 'Idle A', lastActive: Date.now() - 2 * 3600000 },
      2: { url: 'https://active.example/b', title: 'Active B', lastActive: Date.now() - 10000 }
    },
    settings: settings || { enabled: true, idleMinutes: 60, checkMinutes: 5, snoozeMinutes: 30, notify: true },
    snoozed: {},
    sessions: []
  };
}

function setup(db, queryTabs) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = db || dbWithOverrides();
  const calls = { remove: [], created: [], bookmarks: [] };

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        if (message.type === 'sync-tabs' || message.type === 'refresh') return Promise.resolve(store);
        if (message.type === 'settings-changed') return Promise.resolve({ ok: true });
        return Promise.resolve(store);
      }
    },
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'tabkeeper' ? { tabkeeper: store } : {}),
        set: (obj) => {
          if (obj.tabkeeper) Object.assign(store, obj.tabkeeper);
          return Promise.resolve();
        }
      }
    },
    tabs: {
      query: () => { calls.queries = (calls.queries || 0) + 1; return Promise.resolve(queryTabs || []); },
      remove: (id) => { calls.remove.push(id); delete store.tabs[id]; return Promise.resolve(); },
      create: (options) => { calls.created.push(options); return Promise.resolve({ id: 900 + calls.created.length }); }
    },
    bookmarks: {
      create: (options) => { calls.bookmarks.push(options); return Promise.resolve({ id: 'b1' }); }
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store, calls };
}

test('popup lists idle tabs and hides active ones', async () => {
  const { window } = setup();
  assert.ok(await waitFor(() => window.document.querySelectorAll('#idle-list li').length === 1));

  const items = window.document.querySelectorAll('#idle-list li');
  assert.ok(items[0].textContent.includes('Idle A'));
  assert.ok(items[0].textContent.includes('2h ago'));
  assert.equal(window.document.getElementById('idle-empty').hidden, true);
  assert.ok(window.document.getElementById('badge-count').textContent.includes('1 idle'));
});

test('closing an idle tab removes it and updates storage', async () => {
  const { window, store, calls } = setup();
  assert.ok(await waitFor(() => window.document.querySelector('#idle-list button[data-act="close"]')));

  window.document.querySelector('#idle-list button[data-act="close"]').click();
  await tick(60);

  assert.deepEqual(calls.remove, [1]);
  assert.equal(store.tabs[1], undefined);
  assert.equal(window.document.querySelectorAll('#idle-list li').length, 0);
});

test('bookmarking an idle tab passes the url to chrome.bookmarks', async () => {
  const { window, calls } = setup();
  assert.ok(await waitFor(() => window.document.querySelector('#idle-list button[data-act="bookmark"]')));

  window.document.querySelector('#idle-list button[data-act="bookmark"]').click();
  await tick(30);

  assert.equal(calls.bookmarks.length, 1);
  assert.equal(calls.bookmarks[0].url, 'https://idle.example/a');
  assert.ok(calls.bookmarks[0].title.includes('Idle A'));
});

test('snoozing a tab hides it from the idle list', async () => {
  const { window, store } = setup();
  assert.ok(await waitFor(() => window.document.querySelector('#idle-list button[data-act="snooze"]')));

  window.document.querySelector('#idle-list button[data-act="snooze"]').click();
  await tick(60);

  assert.equal(window.document.querySelectorAll('#idle-list li').length, 0);
  assert.ok(store.snoozed[1] > Date.now());
});

test('saving the window stores a named session', async () => {
  const { window, store } = setup(dbWithOverrides(), [
    { url: 'https://one.example', title: 'One' },
    { url: 'https://two.example', title: 'Two' },
    { url: 'https://one.example', title: 'One duplicate' }
  ]);
  await tick();

  window.document.getElementById('session-name').value = 'Research';
  window.document.getElementById('save-session').click();

  assert.ok(await waitFor(() => store.sessions.length === 1));
  const session = store.sessions[0];
  assert.equal(session.name, 'Research');
  assert.equal(session.tabs.map((t) => t.url).join('|'), 'https://one.example|https://two.example');
  assert.ok(window.document.getElementById('session-empty').hidden);
});

test('opening a session creates a tab for each url', async () => {
  const db = dbWithOverrides();
  db.sessions.push({ id: 's1', name: 'Research', createdAt: Date.now(), tabs: [
    { url: 'https://one.example', title: 'One' },
    { url: 'https://two.example', title: 'Two' }
  ]});

  const { window, calls } = setup(db);
  assert.ok(await waitFor(() => window.document.querySelectorAll('#session-list li').length === 1));

  window.document.querySelector('#session-list button[data-act="open-session"]').click();
  await tick(60);

  assert.equal(calls.created.length, 2);
  assert.equal(calls.created.map((c) => c.url).join('|'), 'https://one.example|https://two.example');
});
