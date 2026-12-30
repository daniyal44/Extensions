const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const NOW = new Date(2026, 0, 15, 12, 0).getTime();

test('normalizeSettings fills defaults and clamps junk values', () => {
  const defaults = L.normalizeSettings();
  assert.equal(defaults.idleMinutes, 60);
  assert.equal(defaults.checkMinutes, 5);

  const weird = L.normalizeSettings({ idleMinutes: 0, checkMinutes: -3, snoozeMinutes: 'x', enabled: 0 });
  assert.equal(weird.idleMinutes, 1);
  assert.equal(weird.checkMinutes, 1);
  assert.equal(weird.snoozeMinutes, 30);
  assert.equal(weird.enabled, false);
});

test('isIdle compares lastActive with the idle threshold', () => {
  const tab = { url: 'https://example.com', lastActive: NOW - 120 * 60000 };
  assert.equal(L.isIdle(tab, NOW, 60), true);
  assert.equal(L.isIdle({ url: 'https://example.com', lastActive: NOW - 30 * 60000 }, NOW, 60), false);
  assert.equal(L.isIdle({ url: '', lastActive: NOW - 10 * 60000 }, NOW, 60), false);
  assert.equal(L.isIdle(null, NOW, 60), false);
});

test('computeIdleTabs skips snoozed tabs and maps idle durations', () => {
  const tabs = {
    1: { url: 'https://idle.example', title: 'Idle', lastActive: NOW - 90 * 60000 },
    2: { url: 'https://active.example', title: 'Active', lastActive: NOW - 60 * 1000 },
    3: { url: 'https://snoozed.example', title: 'Snoozed', lastActive: NOW - 90 * 60000 }
  };
  const snoozed = { 3: NOW + 60000 };
  const idle = L.computeIdleTabs(tabs, NOW, { idleMinutes: 60 }, snoozed);
  assert.deepEqual(idle.map((t) => t.id), [1]);
  assert.equal(idle[0].title, 'Idle');
  assert.ok(idle[0].idleFor >= 90 * 60000);
});

test('formatAge buckets minutes, hours and days', () => {
  assert.equal(L.formatAge(0), 'just now');
  assert.equal(L.formatAge(5 * 60000), '5m ago');
  assert.equal(L.formatAge(90 * 60000), '1h ago');
  assert.equal(L.formatAge(48 * 3600000), '2d ago');
});

test('createSession requires a name and tabs, and dedupes urls', () => {
  assert.equal(L.createSession('', [{ url: 'https://a.com' }]).ok, false);
  assert.equal(L.createSession('Work', []).ok, false);
  assert.equal(L.createSession('   ', [{ url: 'https://a.com' }]).ok, false);

  const result = L.createSession('  Work  ', [
    { url: 'https://a.com', title: 'A' },
    { url: 'https://b.com', title: 'B' },
    { url: 'https://a.com', title: 'A duplicate' }
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.session.name, 'Work');
  assert.deepEqual(result.session.tabs.map((t) => t.url), ['https://a.com', 'https://b.com']);
});
