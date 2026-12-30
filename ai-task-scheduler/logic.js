// Pure scheduling helpers shared by the popup and the node test suite.
(function (root) {
  'use strict';

  const PRIORITIES = { 1: 'Low', 2: 'Normal', 3: 'High' };
  const MAX_MINUTES = 24 * 60;

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 't_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function parseTimeToMinutes(value) {
    if (value === null || value === undefined) return null;
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(value).trim());
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  function minutesToTime(minutes) {
    const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    return String(hours).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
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

  function formatTime(ms) {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '--:--';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function formatDuration(minutes) {
    const mins = Number(minutes) || 0;
    if (mins <= 0) return '0m';
    if (mins < 60) return mins + 'm';
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;
    return rest ? hours + 'h ' + rest + 'm' : hours + 'h';
  }

  function describeDue(deadlineMs, now) {
    if (!deadlineMs) return '';
    const current = typeof now === 'number' ? now : Date.now();
    const due = new Date(deadlineMs);
    if (Number.isNaN(due.getTime())) return '';
    const diff = deadlineMs - current;
    if (diff < 0) return 'Overdue';
    const time = formatTime(deadlineMs);
    const startOfToday = new Date(current);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = startOfToday.getTime() + 86400000;
    if (deadlineMs >= startOfToday.getTime() && deadlineMs < startOfTomorrow) return 'Today ' + time;
    if (deadlineMs >= startOfTomorrow && deadlineMs < startOfTomorrow + 86400000) return 'Tomorrow ' + time;
    return due.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ' + time;
  }

  // Returns { ok: true, task } or { ok: false, error }.
  function validateTask(input) {
    const source = input || {};
    const title = String(source.title || '').trim();
    if (!title) return { ok: false, error: 'Task title is required.' };
    if (title.length > 300) return { ok: false, error: 'Title is too long (max 300 characters).' };

    const minutes = Number(source.estimateMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) return { ok: false, error: 'Estimate must be a positive number of minutes.' };
    if (minutes > MAX_MINUTES) return { ok: false, error: 'Estimate is too long (max 24 hours).' };

    const deadline = source.deadline ? parseLocalDateTime(source.deadline) : null;
    if (source.deadline && deadline === null) return { ok: false, error: 'Enter a valid due date and time.' };

    const priorityValue = Number(source.priority);
    const priority = [1, 2, 3].indexOf(priorityValue) !== -1 ? priorityValue : 2;

    return {
      ok: true,
      task: {
        id: source.id || newId(),
        title: title,
        estimateMinutes: Math.round(minutes),
        deadline: deadline,
        priority: priority,
        createdAt: source.createdAt || Date.now()
      }
    };
  }

  // Greedy day planner: deadline order, breaks between tasks, overflow reported.
  function scheduleDay(tasks, settings, now) {
    const current = typeof now === 'number' ? now : Date.now();
    const list = Array.isArray(tasks) ? tasks : [];
    const settings_ = settings || {};
    const startMin = parseTimeToMinutes(settings_.workStart);
    const endMin = parseTimeToMinutes(settings_.workEnd);
    const breakMin = Math.max(0, Math.min(120, Number(settings_.breakMinutes) || 0));

    if (startMin === null || endMin === null) {
      return { blocks: [], unscheduled: list.slice(), warnings: ['Set a valid work window, e.g. 09:00-17:00.'] };
    }
    if (endMin <= startMin) {
      return { blocks: [], unscheduled: list.slice(), warnings: ['Work end must be after work start.'] };
    }

    const dayStart = new Date(current);
    dayStart.setHours(0, 0, 0, 0);
    const toMs = (minutes) => dayStart.getTime() + minutes * 60000;

    const ordered = list.slice().sort((a, b) => {
      const ad = a.deadline || Infinity;
      const bd = b.deadline || Infinity;
      if (ad !== bd) return ad - bd;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return a.createdAt - b.createdAt;
    });

    const blocks = [];
    const unscheduled = [];
    const warnings = [];
    let cursor = startMin;

    for (const task of ordered) {
      if (breakMin > 0 && blocks.length > 0 && cursor + breakMin <= endMin) {
        blocks.push({ kind: 'break', taskId: null, title: 'Break', start: toMs(cursor), end: toMs(cursor + breakMin) });
        cursor += breakMin;
      }
      const end = cursor + task.estimateMinutes;
      if (end > endMin) {
        unscheduled.push(task);
        continue;
      }
      blocks.push({
        kind: 'task',
        taskId: task.id,
        title: task.title,
        start: toMs(cursor),
        end: toMs(end),
        priority: task.priority,
        deadline: task.deadline || null
      });
      if (task.deadline && toMs(end) > task.deadline) warnings.push('"' + task.title + '" finishes after its due time.');
      cursor = end;
    }

    return { blocks: blocks, unscheduled: unscheduled, warnings: warnings };
  }

  const api = {
    PRIORITIES: PRIORITIES,
    newId: newId,
    parseTimeToMinutes: parseTimeToMinutes,
    minutesToTime: minutesToTime,
    parseLocalDateTime: parseLocalDateTime,
    toLocalInputValue: toLocalInputValue,
    formatTime: formatTime,
    formatDuration: formatDuration,
    describeDue: describeDue,
    validateTask: validateTask,
    scheduleDay: scheduleDay
  };

  root.SmartScheduleLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
