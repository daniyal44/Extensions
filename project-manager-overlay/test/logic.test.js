const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('parseLocalDateTime returns null for empty input', () => {
  assert.equal(L.parseLocalDateTime(''), null);
  assert.equal(L.parseLocalDateTime(null), null);
  assert.equal(L.parseLocalDateTime('not a date'), null);
});

test('parseLocalDateTime keeps local time components', () => {
  const ts = L.parseLocalDateTime('2026-12-31T09:30');
  assert.ok(ts !== null);
  const d = new Date(ts);
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 31);
  assert.equal(d.getHours(), 9);
  assert.equal(d.getMinutes(), 30);
});

test('toLocalInputValue round-trips a local date', () => {
  const d = new Date(2026, 0, 2, 3, 4);
  assert.equal(L.toLocalInputValue(d.getTime()), '2026-01-02T03:04');
  assert.equal(L.toLocalInputValue(null), '');
});

test('validateTask rejects an empty or whitespace title', () => {
  assert.equal(L.validateTask({ title: '' }).ok, false);
  assert.equal(L.validateTask({ title: '   ' }).ok, false);
});

test('validateTask rejects an invalid due date', () => {
  assert.equal(L.validateTask({ title: 'Buy milk', due: 'not-a-date' }).ok, false);
});

test('validateTask builds a task and splits comma separated tags', () => {
  const result = L.validateTask({ title: '  Buy milk  ', due: '2026-12-31T09:30', tags: 'shop, home' });
  assert.equal(result.ok, true);
  assert.equal(result.task.title, 'Buy milk');
  assert.deepEqual(result.task.tags, ['shop', 'home']);
  assert.equal(result.task.done, false);
  assert.ok(result.task.id);
});

test('validateTask keeps array tags as given', () => {
  const result = L.validateTask({ title: 'Task', tags: ['shop, home', 'shop'] });
  assert.deepEqual(result.task.tags, ['shop, home', 'shop']);
});

test('validateTask enforces the tag limit', () => {
  const result = L.validateTask({ title: 'Task', tags: ['a', 'b', 'c', 'd', 'e', 'f'] });
  assert.equal(result.ok, true);
  assert.equal(result.task.tags.length, L.MAX_TAGS);
});

test('sortTasks puts incomplete tasks first and orders by due date', () => {
  const tasks = [
    { id: 'a', title: 'later', done: false, due: new Date(2026, 0, 20).getTime(), createdAt: 1 },
    { id: 'b', title: 'done', done: true, due: new Date(2026, 0, 2).getTime(), createdAt: 2 },
    { id: 'c', title: 'sooner', done: false, due: new Date(2026, 0, 10).getTime(), createdAt: 3 },
    { id: 'd', title: 'no due', done: false, due: null, createdAt: 4 }
  ];
  assert.deepEqual(L.sortTasks(tasks).map((t) => t.id), ['c', 'a', 'd', 'b']);
});

test('formatDue labels today, tomorrow and overdue', () => {
  const now = new Date(2026, 0, 15, 12, 0).getTime();
  assert.equal(L.formatDue(new Date(2026, 0, 15, 18, 0).getTime(), now).indexOf('Today'), 0);
  assert.equal(L.formatDue(new Date(2026, 0, 16, 9, 0).getTime(), now).indexOf('Tomorrow'), 0);
  assert.equal(L.formatDue(new Date(2026, 0, 15, 10, 0).getTime(), now), 'Overdue · 2h ago');
  assert.equal(L.formatDue(null, now), 'No due date');
});
