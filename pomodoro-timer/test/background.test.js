const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(initial) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = { pomo: initial || null };
  const listeners = { message: [] };
  const alarms = { created: [], cleared: 0 };
  const notifications = [];

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key ? { [key]: store[key] } : {}),
        set: (obj) => { Object.assign(store, obj); return Promise.resolve(); }
      }
    },
    alarms: {
      create: (name, options) => { alarms.created.push({ name, options }); return Promise.resolve(); },
      clear: () => { alarms.cleared += 1; return Promise.resolve(true); },
      onAlarm: { addListener: () => {} }
    },
    notifications: {
      create: (id, options) => { notifications.push({ id, options }); return Promise.resolve(); }
    },
    runtime: {
      onMessage: { addListener: (fn) => listeners.message.push(fn) },
      onInstalled: { addListener: () => {} }
    }
  }

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, store, listeners, alarms, notifications };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

function initialState() {
  return {
    settings: { workMs: 25 * 60000, breakMs: 5 * 60000, longBreakMs: 15 * 60000, longBreakInterval: 4, autoStartBreak: false, autoStartWork: false },
    phase: 'work',
    running: false,
    endsAt: 0,
    remainingMs: 25 * 60000,
    sessions: 0,
    completedFocus: 0
  };
}

test('start arms the timer and an alarm', async () => {
  const { store, listeners, alarms } = setup(initialState());
  const response = await ask(listeners, { type: 'start' });

  assert.equal(response.ok, true);
  assert.equal(response.state.running, true);
  assert.ok(response.state.endsAt > Date.now());
  assert.equal(alarms.created.length, 1);
  assert.equal(alarms.created[0].name, 'pomo-done');
  assert.ok(store.pomo.running);
});

test('pause keeps the remaining time and clears the alarm', async () => {
  const { listeners, alarms } = setup(initialState());
  await ask(listeners, { type: 'start' });
  await tick(1100);
  const response = await ask(listeners, { type: 'pause' });

  assert.equal(response.state.running, false);
  assert.ok(response.state.remainingMs > 0 && response.state.remainingMs < 25 * 60000);
  assert.ok(alarms.cleared >= 1);
});

test('reset returns to a fresh work timer', async () => {
  const { listeners } = setup(initialState());
  await ask(listeners, { type: 'start' });
  const response = await ask(listeners, { type: 'reset' });

  assert.equal(response.state.phase, 'work');
  assert.equal(response.state.running, false);
  assert.equal(response.state.remainingMs, 25 * 60000);
});

test('completing a work session moves to a break and notifies', async () => {
  const { listeners, notifications } = setup(initialState());
  const response = await ask(listeners, {
    type: 'complete',
    now: Date.parse('2026-01-10T00:00:00Z')
  });

  assert.equal(response.ok, true);
  assert.equal(response.state.phase, 'break');
  assert.equal(response.state.sessions, 1);
  assert.equal(response.state.completedFocus, 1);
  assert.equal(response.state.running, false);
  assert.equal(notifications.length, 1);
  assert.match(notifications[0].options.title, /Focus session complete/);
});

test('with autoStartBreak the break starts immediately', async () => {
  const { listeners, alarms } = setup({
    ...initialState(),
    settings: { ...initialState().settings, autoStartBreak: true }
  });

  const now = Date.now();
  const response = await ask(listeners, { type: 'complete', now: now });
  assert.equal(response.state.phase, 'break');
  assert.equal(response.state.running, true);
  assert.ok(response.state.endsAt > now);
  assert.ok(alarms.created.length >= 1);
});
