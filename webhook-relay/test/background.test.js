const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup() {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const store = {};
  const listeners = { message: [] };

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
  return { store, listeners };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('log-event stores the event and list-events returns it newest first', async () => {
  const { store, listeners } = setup();

  const first = await ask(listeners, {
    type: 'log-event',
    path: '/hooks/one',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"action":"first"}'
  });
  const second = await ask(listeners, {
    type: 'log-event',
    path: '/hooks/two',
    method: 'GET',
    body: '{"action":"second"}'
  });

  assert.equal(first.ok, true);
  assert.equal(first.count, 1);
  assert.equal(first.event.action, 'first');
  assert.equal(second.count, 2);
  assert.ok(store.hookrelay.events.length === 2);

  const list = await ask(listeners, { type: 'list-events' });
  assert.equal(list.events.length, 2);
  assert.equal(list.events[0].path, '/hooks/two');
});

test('replay-event returns a replay result for a stored event', async () => {
  const { listeners } = setup();
  const logged = await ask(listeners, {
    type: 'log-event',
    path: '/hooks/payments',
    body: '{"action":"payment.succeeded"}'
  });

  const replay = await ask(listeners, { type: 'replay-event', event: logged.event });
  assert.equal(replay.ok, true);
  assert.equal(replay.replay.originalId, logged.event.id);
  assert.equal(replay.replay.action, 'payment.succeeded');
  assert.equal(replay.replay.result.status, 200);
});

test('delete-events removes selected ids and clear-events empties the log', async () => {
  const { listeners } = setup();

  const first = await ask(listeners, { type: 'log-event', path: '/a', body: '{"action":"a"}' });
  await ask(listeners, { type: 'log-event', path: '/b', body: '{"action":"b"}' });

  const removed = await ask(listeners, { type: 'delete-events', ids: [first.event.id] });
  assert.equal(removed.ok, true);
  assert.equal(removed.count, 1);

  const cleared = await ask(listeners, { type: 'clear-events' });
  assert.equal(cleared.ok, true);
  assert.equal(cleared.count, 0);
});
