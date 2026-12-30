// Pure helpers for the Pomodoro timer state machine.
(function (root) {
  'use strict';

  const PHASES = ['work', 'break', 'longBreak'];

  const DEFAULT_SETTINGS = {
    workMs: 25 * 60 * 1000,
    breakMs: 5 * 60 * 1000,
    longBreakMs: 15 * 60 * 1000,
    longBreakInterval: 4,
    autoStartBreak: true,
    autoStartWork: false
  };

  function durationForPhase(phase, settings) {
    const config = settings || DEFAULT_SETTINGS;
    if (phase === 'break') return config.breakMs;
    if (phase === 'longBreak') return config.longBreakMs;
    return config.workMs;
  }

  function normalizeSettings(input) {
    const source = input || {};
    const minutes = (value, fallback, max) => {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.min(max, Math.max(1, Math.round(parsed)));
    };

    return {
      workMs: minutes(source.workMinutes, 25, 180) * 60000,
      breakMs: minutes(source.breakMinutes, 5, 60) * 60000,
      longBreakMs: minutes(source.longBreakMinutes, 15, 60) * 60000,
      longBreakInterval: Math.min(10, Math.max(2, Number(source.longBreakInterval) || DEFAULT_SETTINGS.longBreakInterval)),
      autoStartBreak: Boolean(source.autoStartBreak),
      autoStartWork: Boolean(source.autoStartWork)
    };
  }

  function formatTime(ms) {
    const totalSeconds = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ':' + String(seconds).padStart(2, '0');
  }

  function computeRemaining(state, now) {
    const current = typeof now === 'number' ? now : Date.now();
    if (state && state.running && state.endsAt) return Math.max(0, state.endsAt - current);
    return Math.max(0, Number(state && state.remainingMs) || 0);
  }

  function completePhase(state, now) {
    const current = typeof now === 'number' ? now : Date.now();
    const config = normalizeSettings(state.settings);
    const wasWork = state.phase === 'work';
    const sessions = (Number(state.sessions) || 0) + (wasWork ? 1 : 0);
    const completedFocus = (Number(state.completedFocus) || 0) + (wasWork ? 1 : 0);
    const phase = wasWork
      ? (sessions % config.longBreakInterval === 0 ? 'longBreak' : 'break')
      : 'work';
    const total = durationForPhase(phase, config);
    const autoStart = wasWork ? config.autoStartBreak : config.autoStartWork;

    return {
      settings: config,
      phase: phase,
      running: Boolean(autoStart),
      endsAt: autoStart ? current + total : 0,
      remainingMs: total,
      sessions: sessions,
      completedFocus: completedFocus
    };
  }

  function normalizeState(state) {
    const source = state || {};
    const settings = normalizeSettings(source.settings);
    const phase = PHASES.includes(source.phase) ? source.phase : 'work';
    return {
      settings: settings,
      phase: phase,
      running: Boolean(source.running),
      endsAt: Number(source.endsAt) || 0,
      remainingMs: Number(source.remainingMs) || durationForPhase(phase, settings),
      sessions: Number(source.sessions) || 0,
      completedFocus: Number(source.completedFocus) || 0
    };
  }

  const api = {
    PHASES: PHASES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    durationForPhase: durationForPhase,
    normalizeSettings: normalizeSettings,
    formatTime: formatTime,
    computeRemaining: computeRemaining,
    completePhase: completePhase,
    normalizeState: normalizeState
  };

  root.PomodoroLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
