// Pure helpers for subscription tracking and date math.
(function (root) {
  'use strict';

  const INTERVALS = {
    weekly: { label: 'Weekly' },
    monthly: { label: 'Monthly' },
    yearly: { label: 'Yearly' }
  };

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function normalizeInterval(interval) {
    return INTERVALS[interval] ? interval : 'monthly';
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function lastDayOfMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  // Advance a due timestamp by one interval, clamping month ends (Jan 31 -> Feb 28/29).
  function advanceDue(timestamp, interval) {
    const time = Number(timestamp);
    if (!Number.isFinite(time)) return null;

    const date = new Date(time);
    const next = new Date(date.getTime());
    const interval_ = normalizeInterval(interval);

    if (interval_ === 'weekly') {
      next.setDate(next.getDate() + 7);
    } else if (interval_ === 'yearly') {
      const day = date.getDate();
      const year = date.getFullYear() + 1;
      const targetDay = (date.getMonth() === 1 && day === 29 && !isLeapYear(year)) ? 28 : day;
      next.setDate(1);
      next.setFullYear(year);
      next.setMonth(date.getMonth());
      next.setDate(targetDay);
    } else {
      const day = date.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const lastDay = lastDayOfMonth(next.getFullYear(), next.getMonth());
      next.setDate(Math.min(day, lastDay));
    }

    return next.getTime();
  }

  function toTimestamp(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function toDateTimeInput(timestamp) {
    const time = Number(timestamp);
    if (!Number.isFinite(time)) return '';
    const date = new Date(time);
    const pad = (value) => String(value).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function fromDateTimeInput(value) {
    if (!value) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function normalizeSubscriptionInput(input) {
    const source = input || {};
    const name = String(source.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name) return { ok: false, error: 'Name is required.' };

    const amount = Number(source.amount);
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Enter an amount greater than 0.' };

    const interval = normalizeInterval(source.interval);
    const nextDue = toTimestamp(source.nextDue);
    if (nextDue === null) return { ok: false, error: 'Enter a valid next due date.' };

    let remindDaysBefore = parseInt(source.remindDaysBefore, 10);
    if (!Number.isFinite(remindDaysBefore)) remindDaysBefore = 0;
    remindDaysBefore = Math.max(0, Math.min(365, remindDaysBefore));

    return {
      ok: true,
      value: {
        name: name,
        amount: amount,
        currency: String(source.currency || 'USD').slice(0, 3).toUpperCase(),
        interval: interval,
        nextDue: nextDue,
        remindDaysBefore: remindDaysBefore,
        note: String(source.note || '').slice(0, 200)
      }
    };
  }

  function addSubscription(subs, input, now) {
    const normalized = normalizeSubscriptionInput(input);
    if (!normalized.ok) return { ok: false, error: normalized.error };

    const timestamp = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    const id = newId();
    const subscription = Object.assign({ id: id, createdAt: timestamp, updatedAt: timestamp }, normalized.value);

    return { ok: true, subscription: subscription, subs: Object.assign({}, subs, { [id]: subscription }) };
  }

  function updateSubscription(subs, id, input) {
    const existing = subs && subs[id];
    if (!existing) return { ok: false, error: 'Subscription not found.' };

    const normalized = normalizeSubscriptionInput(input);
    if (!normalized.ok) return { ok: false, error: normalized.error };

    const timestamp = Date.now();
    const updated = Object.assign({}, existing, normalized.value, {
      id: id,
      createdAt: existing.createdAt,
      updatedAt: timestamp
    });

    return { ok: true, subscription: updated, subs: Object.assign({}, subs, { [id]: updated }) };
  }

  function removeSubscription(subs, id) {
    if (!subs || !subs[id]) return { ok: false, error: 'Subscription not found.' };
    const next = Object.assign({}, subs);
    delete next[id];
    return { ok: true, subs: next };
  }

  function listUpcoming(subs, now) {
    const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    return Object.keys(subs || {}).map((key) => subs[key])
      .filter((sub) => sub && sub.id)
      .map((sub) => Object.assign({}, sub, {
        daysUntil: Math.ceil((Number(sub.nextDue) - nowMs) / 86400000)
      }))
      .sort((a, b) => Number(a.nextDue) - Number(b.nextDue));
  }

  function daysUntil(timestamp, now) {
    const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    return Math.ceil((Number(timestamp) - nowMs) / 86400000);
  }

  function reminderTimestamp(sub) {
    return Number(sub.nextDue) - (Number(sub.remindDaysBefore) || 0) * 86400000;
  }

  function formatAmount(amount, currency) {
    const value = Number(amount);
    if (!Number.isFinite(value)) return '—';
    return value.toFixed(2) + (currency ? ' ' + currency : '');
  }

  function formatDue(timestamp) {
    const time = Number(timestamp);
    if (!Number.isFinite(time)) return '—';
    return new Date(time).toLocaleString();
  }

  function daysLabel(days) {
    if (days < 0) return 'Overdue by ' + Math.abs(days) + 'd';
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return 'In ' + days + ' days';
  }

  const api = {
    INTERVALS: INTERVALS,
    newId: newId,
    normalizeInterval: normalizeInterval,
    advanceDue: advanceDue,
    toTimestamp: toTimestamp,
    toDateTimeInput: toDateTimeInput,
    fromDateTimeInput: fromDateTimeInput,
    normalizeSubscriptionInput: normalizeSubscriptionInput,
    addSubscription: addSubscription,
    updateSubscription: updateSubscription,
    removeSubscription: removeSubscription,
    listUpcoming: listUpcoming,
    daysUntil: daysUntil,
    reminderTimestamp: reminderTimestamp,
    formatAmount: formatAmount,
    formatDue: formatDue,
    daysLabel: daysLabel
  };

  root.SubTrackLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
