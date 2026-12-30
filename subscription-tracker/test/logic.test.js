const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('normalizeInterval defaults unknown intervals to monthly', () => {
  assert.equal(L.normalizeInterval('weekly'), 'weekly');
  assert.equal(L.normalizeInterval('yearly'), 'yearly');
  assert.equal(L.normalizeInterval('fortnightly'), 'monthly');
});

test('advanceDue handles weekly, monthly clamping and yearly leap days', () => {
  const weekly = new Date(L.advanceDue(new Date(2026, 0, 15, 12, 0).getTime(), 'weekly'));
  assert.equal(weekly.getDate(), 22);
  assert.equal(weekly.getHours(), 12);

  const nonLeap = new Date(L.advanceDue(new Date(2026, 0, 31, 12, 0).getTime(), 'monthly'));
  assert.equal(nonLeap.getMonth(), 1);
  assert.equal(nonLeap.getDate(), 28);
  assert.equal(nonLeap.getHours(), 12);

  const leap = new Date(L.advanceDue(new Date(2024, 0, 31, 12, 0).getTime(), 'monthly'));
  assert.equal(leap.getMonth(), 1);
  assert.equal(leap.getDate(), 29);

  const yearly = new Date(L.advanceDue(new Date(2024, 1, 29, 9, 0).getTime(), 'yearly'));
  assert.equal(yearly.getFullYear(), 2025);
  assert.equal(yearly.getMonth(), 1);
  assert.equal(yearly.getDate(), 28);
  assert.equal(yearly.getHours(), 9);

  const mid = new Date(L.advanceDue(new Date(2026, 2, 15, 8, 30).getTime(), 'monthly'));
  assert.equal(mid.getMonth(), 3);
  assert.equal(mid.getDate(), 15);
  assert.equal(mid.getHours(), 8);
});

test('normalizeSubscriptionInput validates name, amount and due date', () => {
  const ok = L.normalizeSubscriptionInput({ name: '  Netflix ', amount: '9.99', interval: 'weekly', nextDue: '2026-01-01T12:00' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.name, 'Netflix');
  assert.equal(ok.value.amount, 9.99);
  assert.equal(ok.value.interval, 'weekly');
  assert.equal(ok.value.currency, 'USD');
  assert.equal(ok.value.remindDaysBefore, 0);
  assert.ok(Number.isFinite(ok.value.nextDue));

  assert.equal(L.normalizeSubscriptionInput({ name: '   ', amount: 5, nextDue: '2026-01-01T12:00' }).ok, false);
  assert.equal(L.normalizeSubscriptionInput({ name: 'X', amount: 0, nextDue: '2026-01-01T12:00' }).ok, false);
  assert.equal(L.normalizeSubscriptionInput({ name: 'X', amount: 5, nextDue: 'not a date' }).ok, false);
});

test('addSubscription adds a new entry with a unique id and keeps the old copy intact', () => {
  const empty = {};
  const result = L.addSubscription(empty, { name: 'Gym', amount: 40, interval: 'monthly', nextDue: '2026-03-01T09:00' }, 1000);

  assert.equal(result.ok, true);
  assert.equal(Object.keys(empty).length, 0);
  assert.equal(Object.keys(result.subs).length, 1);
  const sub = result.subs[result.subscription.id];
  assert.equal(sub.name, 'Gym');
  assert.equal(sub.createdAt, 1000);
  assert.ok(sub.id);
});

test('updateSubscription changes fields and keeps id and createdAt', () => {
  const added = L.addSubscription({}, { name: 'Old', amount: 5, interval: 'weekly', nextDue: '2026-01-01T12:00' }, 500);
  const id = added.subscription.id;

  const result = L.updateSubscription(added.subs, id, { name: 'New', amount: 7.5, interval: 'yearly', nextDue: '2026-05-05T12:00' });
  assert.equal(result.ok, true);
  const sub = result.subs[id];
  assert.equal(sub.name, 'New');
  assert.equal(sub.amount, 7.5);
  assert.equal(sub.interval, 'yearly');
  assert.equal(sub.id, id);
  assert.equal(sub.createdAt, 500);
  assert.ok(sub.updatedAt >= 500);

  assert.equal(L.updateSubscription(added.subs, 'missing', { name: 'X', amount: 1, nextDue: '2026-01-01T12:00' }).ok, false);
});

test('removeSubscription deletes only the target', () => {
  const added = L.addSubscription(L.addSubscription({}, { name: 'A', amount: 1, nextDue: '2026-01-01T12:00' }).subs, { name: 'B', amount: 2, nextDue: '2026-02-01T12:00' });
  const id = Object.keys(added.subs)[0];

  const result = L.removeSubscription(added.subs, id);
  assert.equal(result.ok, true);
  assert.equal(Object.keys(result.subs).length, 1);
  assert.equal(L.removeSubscription(result.subs, 'nope').ok, false);
});

test('listUpcoming sorts by due date and reminderTimestamp shifts early', () => {
  const subs = {
    a: { id: 'a', name: 'A', amount: 1, currency: 'USD', interval: 'monthly', nextDue: new Date(2026, 0, 20, 12).getTime(), remindDaysBefore: 1 },
    b: { id: 'b', name: 'B', amount: 2, currency: 'USD', interval: 'weekly', nextDue: new Date(2026, 0, 10, 12).getTime(), remindDaysBefore: 0 }
  };
  const now = new Date(2026, 0, 5, 12).getTime();
  const items = L.listUpcoming(subs, now);

  assert.equal(items[0].id, 'b');
  assert.equal(items[0].daysUntil, 5);
  assert.equal(items[1].id, 'a');
  assert.equal(items[1].daysUntil, 15);
  assert.equal(L.reminderTimestamp(subs.a), new Date(2026, 0, 19, 12).getTime());
  assert.equal(L.daysLabel(0), 'Due today');
  assert.equal(L.daysLabel(-2), 'Overdue by 2d');
});
