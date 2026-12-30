const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('parseHeaders handles lines, trims and keeps the last duplicate', () => {
  const headers = L.parseHeaders('Content-Type: application/json\nX-Test: 1\nX-Test: 2\n\nnot a header');
  assert.deepEqual(headers, { 'Content-Type': 'application/json', 'X-Test': '2' });
  assert.deepEqual(L.parseHeaders(''), {});
});

test('parseBody detects JSON and keeps raw text when invalid', () => {
  const json = L.parseBody('{"action":"paid"}');
  assert.equal(json.isJson, true);
  assert.deepEqual(json.value, { action: 'paid' });
  assert.equal(json.raw, '{"action":"paid"}');

  const text = L.parseBody('plain body');
  assert.equal(text.isJson, false);
  assert.equal(text.value, null);
  assert.equal(text.raw, 'plain body');

  const empty = L.parseBody('   ');
  assert.equal(empty.raw, '');
  assert.equal(empty.value, null);
});

test('extractAction reads action, type, event or name', () => {
  assert.equal(L.extractAction({ action: 'paid', type: 'ignored' }), 'paid');
  assert.equal(L.extractAction({ type: 'created' }), 'created');
  assert.equal(L.extractAction({ event: 'updated' }), 'updated');
  assert.equal(L.extractAction({ name: 'demo' }), 'demo');
  assert.equal(L.extractAction('{"action":"from-string"}'), 'from-string');
  assert.equal(L.extractAction('not json'), '');
  assert.equal(L.extractAction(null), '');
});

test('buildEvent creates a complete event', () => {
  const event = L.buildEvent({
    path: '/hooks/payments',
    method: 'post',
    headers: { 'Content-Type': 'application/json' },
    body: '{"action":"payment.succeeded","amount":100}'
  });

  assert.ok(event.id);
  assert.ok(!Number.isNaN(Date.parse(event.receivedAt)));
  assert.equal(event.method, 'POST');
  assert.equal(event.path, '/hooks/payments');
  assert.deepEqual(event.headers, { 'Content-Type': 'application/json' });
  assert.deepEqual(event.body, { action: 'payment.succeeded', amount: 100 });
  assert.equal(event.action, 'payment.succeeded');
  assert.equal(event.isJson, true);
  assert.ok(event.size > 0);
});

test('buildEvent handles invalid JSON and a default path', () => {
  const event = L.buildEvent({ body: 'not json' });
  assert.equal(event.path, '/');
  assert.equal(event.method, 'POST');
  assert.equal(event.isJson, false);
  assert.equal(event.body, null);
  assert.equal(event.action, '');
});

test('filterEvents combines path and action filters case-insensitively', () => {
  const events = [
    { path: '/hooks/payments', action: 'payment.succeeded' },
    { path: '/hooks/users', action: 'user.created' },
    { path: '/other', action: 'payment.failed' }
  ];

  assert.equal(L.filterEvents(events, { path: '/hooks' }).length, 2);
  assert.equal(L.filterEvents(events, { action: 'payment' }).length, 2);
  assert.equal(L.filterEvents(events, { path: '/hooks', action: 'succeeded' }).length, 1);
  assert.equal(L.filterEvents(events, { path: '/zzz' }).length, 0);
  assert.equal(L.filterEvents(events, {}).length, 3);
});

test('sortEvents returns newest first without mutating input', () => {
  const events = [
    { id: 'a', receivedAt: '2026-01-01T00:00:00Z' },
    { id: 'b', receivedAt: '2026-01-03T00:00:00Z' },
    { id: 'c', receivedAt: '2026-01-02T00:00:00Z' }
  ];
  const sorted = L.sortEvents(events);
  assert.deepEqual(sorted.map((event) => event.id), ['b', 'c', 'a']);
  assert.deepEqual(events.map((event) => event.id), ['a', 'b', 'c']);
});

test('replayEvent returns a normalized replay result', () => {
  const event = L.buildEvent({ path: '/hooks/payments', body: '{"action":"paid","amount":5}' });
  const replay = L.replayEvent(event);

  assert.equal(replay.ok, true);
  assert.equal(replay.originalId, event.id);
  assert.equal(replay.path, '/hooks/payments');
  assert.equal(replay.action, 'paid');
  assert.deepEqual(replay.payload, { action: 'paid', amount: 5 });
  assert.equal(replay.result.status, 200);
  assert.ok(replay.replayedAt);

  assert.equal(L.replayEvent(null).ok, false);
});

test('computeStats counts events, actions and the latest time', () => {
  const events = [
    { action: 'paid', receivedAt: '2026-01-01T00:00:00Z' },
    { action: 'paid', receivedAt: '2026-01-02T00:00:00Z' },
    { action: '', receivedAt: '2026-01-03T00:00:00Z' }
  ];
  const stats = L.computeStats(events);
  assert.equal(stats.total, 3);
  assert.equal(stats.byAction.paid, 2);
  assert.equal(stats.byAction['(none)'], 1);
  assert.equal(stats.lastEventAt, '2026-01-03T00:00:00Z');
});

test('formatBytes scales sizes', () => {
  assert.equal(L.formatBytes(0), '0 B');
  assert.equal(L.formatBytes(512), '512 B');
  assert.equal(L.formatBytes(2048), '2.0 KB');
});
