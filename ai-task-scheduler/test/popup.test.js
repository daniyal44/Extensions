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

function setup(seed) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = seed || {};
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
  window.eval(popupSrc);
  return { window, store, sent };
}

function addTask(window, title, minutes, priority) {
  window.document.getElementById('title').value = title;
  window.document.getElementById('minutes').value = String(minutes);
  window.document.getElementById('priority').value = String(priority || 2);
  window.document.getElementById('add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
}

test('popup loads empty and asks for a task', async () => {
  const { window } = setup();
  await tick();
  assert.equal(window.document.querySelectorAll('#task-list li').length, 0);
  assert.equal(window.document.getElementById('task-empty').hidden, false);
  assert.equal(window.document.getElementById('schedule-empty').hidden, false);
});

test('popup adds a task and persists it', async () => {
  const { window, store } = setup();
  addTask(window, 'Write report', 45, 3);
  await tick();

  const items = window.document.querySelectorAll('#task-list li');
  assert.equal(items.length, 1);
  assert.ok(items[0].textContent.includes('Write report'));
  assert.ok(items[0].textContent.includes('High'));

  const saved = store.smartschedule.tasks;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].title, 'Write report');
  assert.equal(saved[0].estimateMinutes, 45);
  assert.equal(saved[0].priority, 3);
});

test('popup generates a schedule and renders blocks', async () => {
  const { window, store } = setup();
  addTask(window, 'Write report', 45, 2);
  addTask(window, 'Review PR', 30, 3);
  await tick();
  window.document.getElementById('generate').click();
  await tick();

  const blocks = window.document.querySelectorAll('#schedule .block');
  assert.ok(blocks.length >= 3, 'expected task, break and task blocks, got ' + blocks.length);
  assert.equal(blocks[0].querySelector('.time').textContent.slice(0, 5), '09:00');
  assert.equal(blocks[1].classList.contains('break'), true);

  const saved = store.smartschedule.schedule;
  assert.ok(saved);
  assert.equal(saved.blocks.length, 3);
  assert.equal(saved.unscheduled.length, 0);
});

test('popup reports tasks that do not fit', async () => {
  const { window, store } = setup();
  window.document.getElementById('work-end').value = '09:15';
  window.document.getElementById('work-end').dispatchEvent(new window.Event('change', { bubbles: true }));
  addTask(window, 'Big task', 120, 2);
  await tick();
  window.document.getElementById('generate').click();

  assert.ok(await waitFor(() => window.document.querySelector('#schedule .unscheduled')));
  assert.equal(store.smartschedule.schedule.unscheduled.length, 1);
});

test('popup restores tasks and schedule from storage', async () => {
  const seed = {};
  const first = setup(seed);
  addTask(first.window, 'Persisted task', 20, 2);
  first.window.document.getElementById('generate').click();
  await tick();

  assert.ok(await waitFor(() => Boolean(seed.smartschedule && seed.smartschedule.schedule)));

  const second = setup(seed);
  assert.equal(await waitFor(() => second.window.document.querySelectorAll('#task-list li').length, 500), true);
  assert.equal(await waitFor(() => second.window.document.querySelectorAll('#schedule .block').length >= 1, 500), true);
});

test('popup deletes a task and clears its schedule', async () => {
  const { window, store } = setup();
  addTask(window, 'Temporary', 15, 2);
  await tick();
  window.document.getElementById('generate').click();
  await tick();
  assert.ok(store.smartschedule.schedule);

  window.document.querySelector('#task-list button[data-act="delete"]').click();
  await tick();

  assert.equal(window.document.querySelectorAll('#task-list li').length, 0);
  assert.equal(store.smartschedule.tasks.length, 0);
  assert.equal(store.smartschedule.schedule, null);
});
