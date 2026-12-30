importScripts('logic.js');

const L = globalThis.PomodoroLogic;
const KEY = 'pomo';
const ALARM = 'pomo-done';

async function readState() {
  const data = await chrome.storage.local.get(KEY);
  return L.normalizeState(data[KEY]);
}

async function writeState(state) {
  await chrome.storage.local.set({ [KEY]: state });
}

async function scheduleAlarm(ms) {
  await chrome.alarms.clear(ALARM);
  if (ms > 0) {
    await chrome.alarms.create(ALARM, { delayInMinutes: Math.max(1, Math.ceil(ms / 60000)) });
  }
}

async function clearAlarm() {
  await chrome.alarms.clear(ALARM);
}

async function notify(title, message) {
  try {
    await chrome.notifications.create('pomo-notification', {
      type: 'basic',
      title: title,
      message: message
    });
  } catch (err) {
    // Notifications are best effort.
  }
}

async function startTimer(state) {
  if (state.running) return state;
  const total = state.remainingMs || L.durationForPhase(state.phase, state.settings);
  state.running = true;
  state.endsAt = Date.now() + total;
  state.remainingMs = total;
  await writeState(state);
  await scheduleAlarm(state.endsAt - Date.now());
  return state;
}

async function pauseTimer(state) {
  if (!state.running) return state;
  state.remainingMs = Math.max(0, state.endsAt - Date.now());
  state.running = false;
  state.endsAt = 0;
  await writeState(state);
  await clearAlarm();
  return state;
}

async function resetTimer(state) {
  state.running = false;
  state.endsAt = 0;
  state.remainingMs = L.durationForPhase(state.phase, state.settings);
  await writeState(state);
  await clearAlarm();
  return state;
}

async function finishPhase(state, now) {
  const current = typeof now === 'number' ? now : Date.now();

  if (state.running && current < state.endsAt) {
    await scheduleAlarm(state.endsAt - current);
    return state;
  }

  const next = L.completePhase(state, current);
  await writeState(next);
  await clearAlarm();

  if (next.running) await scheduleAlarm(next.endsAt - Date.now());

  if (next.phase === 'work') {
    await notify('Break over', 'Time to focus. Your break is finished.');
  } else {
    await notify('Focus session complete', next.phase === 'longBreak'
      ? 'Great work! Take a longer break.'
      : 'Great work! Time for a break.');
  }

  return next;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'get-state') {
    readState().then((state) => {
      sendResponse({ ok: true, state: Object.assign({}, state, { remainingMs: L.computeRemaining(state) }) });
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'start') {
    readState().then((state) => startTimer(state)).then((state) => {
      sendResponse({ ok: true, state: Object.assign({}, state, { remainingMs: L.computeRemaining(state) }) });
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'pause') {
    readState().then((state) => pauseTimer(state)).then((state) => {
      sendResponse({ ok: true, state: Object.assign({}, state, { remainingMs: L.computeRemaining(state) }) });
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'reset') {
    readState().then((state) => resetTimer(state)).then((state) => {
      sendResponse({ ok: true, state: state });
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'save-settings') {
    readState().then((state) => {
      state.settings = L.normalizeSettings(message.settings);
      if (!state.running && state.phase === 'work') state.remainingMs = state.settings.workMs;
      return writeState(state).then(() => ({ ok: true, state: state }));
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  if (message.type === 'complete') {
    readState().then((state) => finishPhase(state, message.now)).then((state) => {
      sendResponse({ ok: true, state: state });
    }).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }

  return false;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM) return;
  readState().then((state) => finishPhase(state)).catch(() => {});
});

chrome.runtime.onInstalled.addListener(() => {
  readState().then((state) => {
    if (!state.remainingMs || state.remainingMs <= 0) {
      state.remainingMs = L.durationForPhase(state.phase, state.settings);
    }
    return writeState(state);
  }).catch(() => {});
});
