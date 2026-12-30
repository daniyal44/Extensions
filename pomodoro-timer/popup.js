// Pomo popup: live countdown, start/pause/reset and settings.
(async function () {
  'use strict';

  const L = window.PomodoroLogic;

  const els = {
    phase: document.getElementById('phase'),
    time: document.getElementById('time'),
    sessions: document.getElementById('sessions'),
    toggle: document.getElementById('toggle'),
    reset: document.getElementById('reset'),
    workMinutes: document.getElementById('workMinutes'),
    breakMinutes: document.getElementById('breakMinutes'),
    longBreakMinutes: document.getElementById('longBreakMinutes'),
    longBreakInterval: document.getElementById('longBreakInterval'),
    autoStartBreak: document.getElementById('autoStartBreak'),
    autoStartWork: document.getElementById('autoStartWork'),
    saveSettings: document.getElementById('saveSettings'),
    status: document.getElementById('status')
  };

  let state = null;

  async function send(message) {
    return await chrome.runtime.sendMessage(message);
  }

  function phaseLabel(phase) {
    if (phase === 'break') return 'Break';
    if (phase === 'longBreak') return 'Long break';
    return 'Focus';
  }

  function render() {
    if (!state) return;
    els.phase.textContent = phaseLabel(state.phase);
    els.time.textContent = L.formatTime(L.computeRemaining(state));
    els.sessions.textContent = (state.completedFocus || 0) + ' focus sessions completed';
    els.toggle.textContent = state.running ? 'Pause' : 'Start';
  }

  async function refresh() {
    const result = await send({ type: 'get-state' });
    if (result && result.ok) {
      state = result.state;
      render();
    }
  }

  els.toggle.addEventListener('click', async () => {
    const result = await send({ type: state.running ? 'pause' : 'start' });
    if (result && result.ok) {
      state = result.state;
      render();
    }
  });

  els.reset.addEventListener('click', async () => {
    const result = await send({ type: 'reset' });
    if (result && result.ok) {
      state = result.state;
      render();
    }
  });

  els.saveSettings.addEventListener('click', async () => {
    const result = await send({
      type: 'save-settings',
      settings: {
        workMinutes: Number(els.workMinutes.value),
        breakMinutes: Number(els.breakMinutes.value),
        longBreakMinutes: Number(els.longBreakMinutes.value),
        longBreakInterval: Number(els.longBreakInterval.value),
        autoStartBreak: els.autoStartBreak.checked,
        autoStartWork: els.autoStartWork.checked
      }
    });

    if (result && result.ok) {
      state = result.state;
      render();
      els.status.textContent = 'Settings saved.';
    } else {
      els.status.textContent = 'Could not save settings.';
    }
  });

  const initial = await send({ type: 'get-state' });
  if (initial && initial.ok) {
    state = initial.state;
    els.workMinutes.value = Math.round(state.settings.workMs / 60000);
    els.breakMinutes.value = Math.round(state.settings.breakMs / 60000);
    els.longBreakMinutes.value = Math.round(state.settings.longBreakMs / 60000);
    els.longBreakInterval.value = state.settings.longBreakInterval;
    els.autoStartBreak.checked = Boolean(state.settings.autoStartBreak);
    els.autoStartWork.checked = Boolean(state.settings.autoStartWork);
    render();
  }

  const timerId = setInterval(refresh, 1000);
  window.__pomoStop = () => clearInterval(timerId);
})();
