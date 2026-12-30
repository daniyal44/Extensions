// Pure helpers shared by the content script and the node test suite.
(function (root) {
  'use strict';

  const MAX_TITLE = 300;
  const MAX_TAGS = 5;
  const MAX_TAG = 30;

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 't_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function domainOf(url) {
    try {
      return new URL(url).hostname || 'about:blank';
    } catch (err) {
      return 'about:blank';
    }
  }

  function parseLocalDateTime(value) {
    if (!value || typeof value !== 'string') return null;
    const ts = new Date(value).getTime();
    return Number.isNaN(ts) ? null : ts;
  }

  function toLocalInputValue(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function cleanTags(input) {
    const raw = Array.isArray(input) ? input : String(input || '').split(',');
    const out = [];
    for (const item of raw) {
      const tag = String(item).trim().slice(0, MAX_TAG);
      if (tag && out.indexOf(tag) === -1) out.push(tag);
      if (out.length >= MAX_TAGS) break;
    }
    return out;
  }

  // Returns { ok: true, task } or { ok: false, error }.
  function validateTask(input) {
    const source = input || {};
    const title = String(source.title || '').trim();
    if (!title) return { ok: false, error: 'Task title is required.' };
    if (title.length > MAX_TITLE) return { ok: false, error: 'Title is too long (max ' + MAX_TITLE + ' characters).' };

    const due = parseLocalDateTime(source.due);
    if (source.due && due === null) return { ok: false, error: 'Enter a valid due date and time.' };

    const task = {
      id: source.id || newId(),
      title: title,
      done: Boolean(source.done),
      due: due,
      tags: cleanTags(source.tags),
      createdAt: source.createdAt || Date.now(),
      updatedAt: Date.now()
    };
    if (source.notifiedAt) task.notifiedAt = source.notifiedAt;
    return { ok: true, task: task };
  }

  function sortTasks(tasks) {
    return (tasks || []).slice().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const ad = a.due || Infinity;
      const bd = b.due || Infinity;
      if (ad !== bd) return ad - bd;
      return a.createdAt - b.createdAt;
    });
  }

  function formatDue(dueMs, now) {
    const current = typeof now === 'number' ? now : Date.now();
    if (!dueMs) return 'No due date';
    const due = new Date(dueMs);
    if (Number.isNaN(due.getTime())) return 'No due date';

    const time = due.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const diff = dueMs - current;
    if (diff < 0) {
      const overdue = Math.abs(diff);
      const days = Math.floor(overdue / 86400000);
      const hours = Math.floor(overdue / 3600000);
      const when = days > 0 ? days + 'd ago' : hours > 0 ? hours + 'h ago' : 'just now';
      return 'Overdue · ' + when;
    }
    const startOfToday = new Date(current);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = startOfToday.getTime() + 86400000;
    if (dueMs >= startOfToday.getTime() && dueMs < startOfTomorrow) return 'Today ' + time;
    if (dueMs >= startOfTomorrow && dueMs < startOfTomorrow + 86400000) return 'Tomorrow ' + time;
    return due.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ' + time;
  }

  const api = {
    MAX_TITLE: MAX_TITLE,
    MAX_TAGS: MAX_TAGS,
    newId: newId,
    domainOf: domainOf,
    parseLocalDateTime: parseLocalDateTime,
    toLocalInputValue: toLocalInputValue,
    cleanTags: cleanTags,
    validateTask: validateTask,
    sortTasks: sortTasks,
    formatDue: formatDue
  };

  root.WebTaskerLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
