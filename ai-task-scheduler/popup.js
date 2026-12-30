// SmartSchedule popup: tasks, day settings, local scheduling.
(function () {
  'use strict';

  const L = window.SmartScheduleLogic;
  const KEY = 'smartschedule';
  const DEFAULTS = { workStart: '09:00', workEnd: '17:00', breakMinutes: 10 };

  const els = {
    form: document.getElementById('add-form'),
    title: document.getElementById('title'),
    minutes: document.getElementById('minutes'),
    priority: document.getElementById('priority'),
    deadline: document.getElementById('deadline'),
    taskList: document.getElementById('task-list'),
    taskEmpty: document.getElementById('task-empty'),
    taskCount: document.getElementById('task-count'),
    workStart: document.getElementById('work-start'),
    workEnd: document.getElementById('work-end'),
    breakMin: document.getElementById('break-min'),
    generate: document.getElementById('generate'),
    schedule: document.getElementById('schedule'),
    scheduleEmpty: document.getElementById('schedule-empty'),
    warnings: document.getElementById('warnings'),
    status: document.getElementById('status')
  };

  const state = {
    tasks: [],
    settings: Object.assign({}, DEFAULTS),
    schedule: null,
    dirty: false
  };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function save() {
    return chrome.storage.local.set({ [KEY]: state }).then(() => {
      chrome.runtime.sendMessage({ type: 'schedule-changed' }).catch(() => {});
    });
  }

  function readSettings() {
    return {
      workStart: els.workStart.value,
      workEnd: els.workEnd.value,
      breakMinutes: Number(els.breakMin.value)
    };
  }

  function renderTasks() {
    els.taskList.textContent = '';
    const tasks = state.tasks.slice().sort((a, b) => a.createdAt - b.createdAt);
    els.taskCount.textContent = tasks.length ? '(' + tasks.length + ')' : '';
    els.taskEmpty.hidden = tasks.length > 0;

    for (const task of tasks) {
      const li = document.createElement('li');
      li.className = 'task';

      const info = document.createElement('div');
      info.className = 'task-info';
      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = task.title;
      const meta = document.createElement('span');
      meta.className = 'task-meta';
      meta.textContent = L.formatDuration(task.estimateMinutes) + ' · ' + L.PRIORITIES[task.priority] +
        (task.deadline ? ' · due ' + L.describeDue(task.deadline) : '');
      info.append(title, meta);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon';
      del.dataset.act = 'delete';
      del.dataset.id = task.id;
      del.textContent = '×';
      del.setAttribute('aria-label', 'Delete "' + task.title + '"');

      li.append(info, del);
      els.taskList.append(li);
    }
  }

  function renderSchedule() {
    els.schedule.textContent = '';
    const schedule = state.schedule;
    const hasBlocks = Boolean(schedule && schedule.blocks && schedule.blocks.length);
    els.scheduleEmpty.hidden = hasBlocks;
    els.warnings.textContent = '';
    if (!schedule) return;

    for (const block of schedule.blocks) {
      const row = document.createElement('div');
      row.className = 'block' + (block.kind === 'break' ? ' break' : '');
      const time = document.createElement('span');
      time.className = 'time';
      time.textContent = L.formatTime(block.start) + '–' + L.formatTime(block.end);
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = block.kind === 'break' ? 'Break' : block.title;
      row.append(time, label);
      els.schedule.append(row);
    }

    if (schedule.unscheduled && schedule.unscheduled.length) {
      const p = document.createElement('p');
      p.className = 'unscheduled';
      p.textContent = 'Not fitted: ' + schedule.unscheduled.map((t) => t.title).join(', ');
      els.schedule.append(p);
    }

    (schedule.warnings || []).forEach((warning) => {
      const p = document.createElement('p');
      p.className = 'warning';
      p.textContent = warning;
      els.warnings.append(p);
    });
  }

  function render() {
    renderTasks();
    renderSchedule();
  }

  function onSettingsChange() {
    state.dirty = true;
    state.settings = readSettings();
    state.schedule = null;
    save().then(() => {
      render();
      setStatus('Day settings updated. Generate a schedule to refresh it.');
    });
  }

  function onGenerate() {
    state.dirty = true;
    state.settings = readSettings();
    const plan = L.scheduleDay(state.tasks, state.settings);
    state.schedule = {
      generatedAt: Date.now(),
      blocks: plan.blocks,
      unscheduled: plan.unscheduled,
      warnings: plan.warnings
    };
    save().then(() => {
      render();
      setStatus(plan.blocks.length ? 'Schedule generated.' : 'Nothing to schedule.');
    });
  }

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = L.validateTask({
      title: els.title.value,
      estimateMinutes: els.minutes.value,
      priority: els.priority.value,
      deadline: els.deadline.value
    });
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    state.tasks.push(result.task);
    state.dirty = true;
    els.title.value = '';
    els.deadline.value = '';
    save().then(() => {
      render();
      setStatus('Task added.');
      els.title.focus();
    });
  });

  els.taskList.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-act="delete"]');
    if (!btn) return;
    state.dirty = true;
    state.tasks = state.tasks.filter((t) => t.id !== btn.dataset.id);
    state.schedule = null;
    save().then(() => {
      render();
      setStatus('Task deleted.');
    });
  });

  [els.workStart, els.workEnd, els.breakMin].forEach((el) => el.addEventListener('change', onSettingsChange));
  els.generate.addEventListener('click', onGenerate);

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    // Do not overwrite anything the user already changed (avoids a load/save race).
    if (!state.dirty) {
      state.tasks = Array.isArray(store.tasks) ? store.tasks : [];
      state.settings = Object.assign({}, DEFAULTS, store.settings || {});
      state.schedule = store.schedule || null;
      els.workStart.value = state.settings.workStart;
      els.workEnd.value = state.settings.workEnd;
      els.breakMin.value = String(state.settings.breakMinutes);
    }
    render();
  });
})();
