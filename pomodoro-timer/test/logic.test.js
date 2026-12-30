const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('default settings and phase durations match the classic pomodoro', () => {
  assert.equal(L.DEFAULT_SETTINGS.workMs, 25 * 60000);
  assert.equal(L.DEFAULT_SETTINGS.breakMs, 5 * 60000);
  assert.equal(L.DEFAULT_SETTINGS.longBreakMs, 15 * 60000);
  assert.equal(L.DEFAULT_SETTINGS.longBreakInterval, 4);

  assert.equal(L.durationForPhase('work', L.DEFAULT_SETTINGS), 25 * 60000);
  assert.equal(L.durationForPhase('break', L.DEFAULT_SETTINGS), 5 * 60000);
  assert.equal(L.durationForPhase('longBreak', L.DEFAULT_SETTINGS), 15 * 60000);
});

test('normalizeSettings merges and clamps minutes', () => {
  const settings = L.normalizeSettings({
    workMinutes: 0,
    breakMinutes: 999,
    longBreakMinutes: 30,
    longBreakInterval: 1,
    autoStartWork: true
  });

  assert.equal(settings.workMs, 60000);
  assert.equal(settings.breakMs, 60 * 60000);
  assert.equal(settings.longBreakMs, 30 * 60000);
  assert.equal(settings.longBreakInterval, 2);
  assert.equal(settings.autoStartWork, true);
  assert.equal(settings.autoStartBreak, false);
});

test('formatTime renders minutes and seconds', () => {
  assert.equal(L.formatTime(1500000), '25:00');
  assert.equal(L.formatTime(0), '0:00');
  assert.equal(L.formatTime(59999), '1:00');
  assert.equal(L.formatTime(61000), '1:01');
});

test('computeRemaining uses endsAt when running and remainingMs otherwise', () => {
  const now = Date.parse('2026-01-10T00:00:00Z');
  const running = { running: true, endsAt: now + 60000, remainingMs: 0 };
  assert.equal(L.computeRemaining(running, now), 60000);

  const paused = { running: false, endsAt: 0, remainingMs: 123000 };
  assert.equal(L.computeRemaining(paused, now), 123000);

  const expired = { running: true, endsAt: now - 1000, remainingMs: 0 };
  assert.equal(L.computeRemaining(expired, now), 0);
});

test('completing a work session moves to a short break and counts a focus', () => {
  const state = {
    phase: 'work',
    running: false,
    endsAt: 0,
    remainingMs: 1500000,
    sessions: 2,
    completedFocus: 2,
    settings: L.normalizeSettings({ workMinutes: 25, breakMinutes: 5, autoStartBreak: false })
  };

  const next = L.completePhase(state, Date.parse('2026-01-10T00:00:00Z'));
  assert.equal(next.phase, 'break');
  assert.equal(next.sessions, 3);
  assert.equal(next.completedFocus, 3);
  assert.equal(next.running, false);
  assert.equal(next.remainingMs, 5 * 60000);
});

test('every fourth completed work session triggers a long break', () => {
  const settings = L.normalizeSettings({ longBreakInterval: 4, autoStartBreak: false });
  let state = { phase: 'work', running: false, endsAt: 0, remainingMs: 1500000, sessions: 0, completedFocus: 0, settings };

  const now = Date.parse('2026-01-10T00:00:00Z');
  for (let i = 0; i < 4; i += 1) {
    if (state.phase !== 'work') {
      state = Object.assign({}, state, { phase: 'work', running: false, endsAt: 0, remainingMs: 25 * 60000 });
    }
    state = L.completePhase(state, now);
  }

  assert.equal(state.phase, 'longBreak');
  assert.equal(state.sessions, 4);
  assert.equal(state.completedFocus, 4);
  assert.equal(state.remainingMs, 15 * 60000);
});

test('a break can auto-start the next work session', () => {
  const settings = L.normalizeSettings({ autoStartWork: true });
  const state = {
    phase: 'break',
    running: false,
    endsAt: 0,
    remainingMs: 300000,
    sessions: 1,
    completedFocus: 1,
    settings: settings
  };

  const now = Date.parse('2026-01-10T00:00:00Z');
  const next = L.completePhase(state, now);
  assert.equal(next.phase, 'work');
  assert.equal(next.running, true);
  assert.equal(next.endsAt, now + 25 * 60000);
});

test('normalizeState defaults invalid values safely', () => {
  const state = L.normalizeState({ phase: 'nope', settings: { workMinutes: 'abc' } });
  assert.equal(state.phase, 'work');
  assert.equal(state.running, false);
  assert.equal(state.sessions, 0);
  assert.equal(state.remainingMs, 25 * 60000);
  assert.equal(state.settings.workMs, 25 * 60000);
});
