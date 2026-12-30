// WebTasker content script: floating task overlay scoped to the current site.
(() => {
  'use strict';

  if (window.__webtaskerLoaded) return;
  window.__webtaskerLoaded = true;

  const L = window.WebTaskerLogic;
  const STORAGE_KEY = 'webtasker';
  const DOMAIN = L.domainOf(location.href);

  const CSS = `
    :host { all: initial; }
    .wt-fab {
      position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
      min-width: 44px; height: 44px; padding: 0 12px; border: 0; border-radius: 999px;
      cursor: pointer; background: #1f6feb; color: #fff;
      font: 600 15px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
    }
    .wt-fab:hover { background: #1a5fd0; }
    .wt-fab[aria-expanded="true"] { background: #24292f; }
    .wt-panel {
      position: fixed; right: 16px; top: 50%; transform: translateY(-50%);
      z-index: 2147483647; width: min(340px, calc(100vw - 32px));
      max-height: min(560px, 70vh); display: flex; flex-direction: column; gap: 10px;
      padding: 12px; border: 1px solid #d0d7de; border-radius: 12px;
      background: #fff; color: #1f2328;
      font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.28);
    }
    .wt-panel[hidden] { display: none; }
    .wt-head { display: flex; align-items: center; gap: 8px; }
    .wt-title { font-size: 15px; font-weight: 600; }
    .wt-count { flex: 1; font-size: 12px; color: #57606a; }
    .wt-icon, .wt-secondary, .wt-primary, .wt-mini, .wt-danger {
      font: inherit; cursor: pointer; border-radius: 6px; border: 1px solid transparent;
    }
    .wt-icon { width: 28px; height: 28px; padding: 0; border-color: #d0d7de; background: #f6f8fa; }
    .wt-form { display: flex; flex-direction: column; gap: 6px; }
    .wt-inline { display: flex; gap: 6px; }
    .wt-form input[type="text"], .wt-form input[type="datetime-local"] {
      flex: 1; min-width: 0; padding: 6px 8px; font: inherit;
      border: 1px solid #d0d7de; border-radius: 6px;
    }
    .wt-primary { padding: 6px 10px; background: #1f6feb; color: #fff; border-color: #1f6feb; }
    .wt-secondary { padding: 6px 10px; background: #f6f8fa; border-color: #d0d7de; }
    .wt-status { margin: 0; font-size: 12px; color: #57606a; }
    .wt-status:empty { display: none; }
    .wt-list { list-style: none; margin: 0; padding: 0; overflow-y: auto;
      display: flex; flex-direction: column; gap: 6px; }
    .wt-row { display: flex; align-items: flex-start; gap: 8px;
      padding: 8px; border: 1px solid #d0d7de; border-radius: 8px; }
    .wt-row.is-done .wt-title { text-decoration: line-through; color: #6e7781; }
    .wt-check { margin-top: 3px; }
    .wt-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .wt-text { font-weight: 500; word-break: break-word; }
    .wt-due, .wt-tag { font-size: 11px; color: #57606a; }
    .wt-tag { align-self: flex-start; background: #f6f8fa; border-radius: 4px; padding: 1px 4px; }
    .wt-actions { display: flex; flex-direction: column; gap: 4px; }
    .wt-mini { padding: 2px 6px; font-size: 11px; border: 1px solid #d0d7de; background: #f6f8fa; }
    .wt-danger { color: #b42318; }
    .wt-empty { margin: 0; font-size: 12px; color: #57606a; text-align: center; }
    .wt-edit { display: flex; flex-direction: column; gap: 6px; width: 100%; }
    .wt-edit input[type="text"], .wt-edit input[type="datetime-local"] {
      padding: 6px 8px; font: inherit; border: 1px solid #d0d7de; border-radius: 6px;
    }
    .wt-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    :focus-visible { outline: 2px solid #1f6feb; outline-offset: 1px; }
  `;

  const TEMPLATE = `
    <button class="wt-fab" data-act="toggle" type="button" aria-expanded="false"
      aria-controls="wt-panel" aria-label="WebTasker, add a task">+</button>
    <section class="wt-panel" id="wt-panel" role="dialog" aria-label="WebTasker tasks" hidden>
      <div class="wt-head">
        <strong class="wt-title">WebTasker</strong>
        <span class="wt-count" aria-live="polite"></span>
        <button class="wt-icon" data-act="close" type="button" aria-label="Close task panel">×</button>
      </div>
      <form class="wt-form" data-act="add">
        <label class="wt-sr" for="wt-title">Task title</label>
        <input id="wt-title" name="title" type="text" maxlength="300"
          placeholder="What needs doing?" autocomplete="off">
        <div class="wt-inline">
          <label class="wt-sr" for="wt-due">Due date and time</label>
          <input id="wt-due" name="due" type="datetime-local">
          <button class="wt-primary" type="submit">Add task</button>
        </div>
        <div class="wt-inline">
          <label class="wt-sr" for="wt-tags">Tags (comma separated)</label>
          <input id="wt-tags" name="tags" type="text" placeholder="work, urgent" autocomplete="off">
        </div>
        <p class="wt-status" role="status" aria-live="polite"></p>
      </form>
      <ul class="wt-list" aria-label="Tasks for this site"></ul>
      <p class="wt-empty" hidden>No tasks for this site yet.</p>
    </section>
  `;

  const host = document.createElement('div');
  host.setAttribute('data-webtasker', 'host');
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + CSS + '</style>' + TEMPLATE;

  const els = {
    panel: root.querySelector('#wt-panel'),
    fab: root.querySelector('.wt-fab'),
    list: root.querySelector('.wt-list'),
    empty: root.querySelector('.wt-empty'),
    count: root.querySelector('.wt-count'),
    form: root.querySelector('.wt-form'),
    title: root.querySelector('#wt-title'),
    due: root.querySelector('#wt-due'),
    tags: root.querySelector('#wt-tags'),
    status: root.querySelector('.wt-status')
  };

  const state = { tasks: [], editingId: null, open: false, dirty: false };
  let statusTimer = null;

  function setStatus(message) {
    els.status.textContent = message;
    clearTimeout(statusTimer);
    if (message) {
      statusTimer = setTimeout(() => { els.status.textContent = ''; }, 4000);
    }
  }

  function setOpen(open) {
    state.open = open;
    els.panel.hidden = !open;
    els.fab.setAttribute('aria-expanded', String(open));
    if (open) els.title.focus();
  }

  function persist() {
    return chrome.storage.local.get(STORAGE_KEY).then((data) => {
      const store = data[STORAGE_KEY] || { tasksByDomain: {} };
      store.tasksByDomain[DOMAIN] = state.tasks;
      return chrome.storage.local.set({ [STORAGE_KEY]: store });
    }).then(() => chrome.runtime.sendMessage({ type: 'tasks-changed' }).catch(() => {}));
  }

  function render() {
    const openCount = state.tasks.filter((t) => !t.done).length;
    els.count.textContent = openCount ? openCount + ' open' : '';
    els.fab.textContent = openCount ? String(openCount) : '+';
    els.fab.setAttribute('aria-label', openCount
      ? 'WebTasker, ' + openCount + ' open tasks'
      : 'WebTasker, add a task');

    els.list.textContent = '';
    const sorted = L.sortTasks(state.tasks);
    els.empty.hidden = sorted.length > 0;
    for (const task of sorted) els.list.append(renderRow(task));
  }

  function renderRow(task) {
    if (state.editingId === task.id) return renderEditRow(task);

    const li = document.createElement('li');
    li.className = 'wt-row' + (task.done ? ' is-done' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'wt-check';
    check.checked = task.done;
    check.setAttribute('aria-label', 'Mark "' + task.title + '" as ' + (task.done ? 'open' : 'done'));
    check.addEventListener('change', () => toggleTask(task.id, check.checked));

    const body = document.createElement('div');
    body.className = 'wt-body';
    const title = document.createElement('span');
    title.className = 'wt-text';
    title.textContent = task.title;
    body.append(title);
    if (task.due) {
      const due = document.createElement('span');
      due.className = 'wt-due';
      due.textContent = L.formatDue(task.due);
      body.append(due);
    }
    for (const tag of task.tags) {
      const chip = document.createElement('span');
      chip.className = 'wt-tag';
      chip.textContent = tag;
      body.append(chip);
    }

    const actions = document.createElement('div');
    actions.className = 'wt-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'wt-mini';
    edit.dataset.act = 'edit';
    edit.dataset.id = task.id;
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', 'Edit "' + task.title + '"');
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'wt-mini wt-danger';
    del.dataset.act = 'delete';
    del.dataset.id = task.id;
    del.textContent = 'Delete';
    del.setAttribute('aria-label', 'Delete "' + task.title + '"');
    actions.append(edit, del);

    li.append(check, body, actions);
    return li;
  }

  function renderEditRow(task) {
    const li = document.createElement('li');
    li.className = 'wt-row';

    const form = document.createElement('form');
    form.className = 'wt-edit';

    const title = document.createElement('input');
    title.type = 'text';
    title.maxLength = 300;
    title.value = task.title;
    title.setAttribute('aria-label', 'Task title');

    const due = document.createElement('input');
    due.type = 'datetime-local';
    due.value = task.due ? L.toLocalInputValue(task.due) : '';
    due.setAttribute('aria-label', 'Due date and time');

    const tags = document.createElement('input');
    tags.type = 'text';
    tags.value = task.tags.join(', ');
    tags.setAttribute('aria-label', 'Tags, comma separated');

    const actions = document.createElement('div');
    actions.className = 'wt-inline';
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'wt-secondary';
    save.textContent = 'Save';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'wt-secondary';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', () => { state.editingId = null; render(); });
    actions.append(save, cancel);

    form.append(title, due, actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      saveTask(task.id, {
        title: title.value,
        due: due.value,
        tags: tags.value,
        done: task.done,
        createdAt: task.createdAt,
        notifiedAt: task.notifiedAt
      });
    });

    li.append(form);
    return li;
  }

  function toggleTask(id, done) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    state.dirty = true;
    task.done = done;
    task.updatedAt = Date.now();
    persist().then(render);
  }

  function removeTask(id) {
    state.dirty = true;
    state.tasks = state.tasks.filter((t) => t.id !== id);
    setStatus('Task deleted.');
    persist().then(render);
  }

  function saveTask(id, input) {
    const existing = state.tasks.find((t) => t.id === id);
    if (!existing) return;
    const result = L.validateTask(Object.assign({}, input, { id: id, done: existing.done, createdAt: existing.createdAt }));
    if (!result.ok) { setStatus(result.error); return; }
    const index = state.tasks.findIndex((t) => t.id === id);
    state.tasks[index] = result.task;
    state.dirty = true;
    state.editingId = null;
    persist().then(() => { render(); setStatus('Task updated.'); });
  }

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = L.validateTask({ title: els.title.value, due: els.due.value, tags: els.tags.value });
    if (!result.ok) { setStatus(result.error); return; }
    state.tasks.push(result.task);
    state.dirty = true;
    els.title.value = '';
    els.due.value = '';
    els.tags.value = '';
    persist().then(() => { render(); setStatus('Task added.'); els.title.focus(); });
  });

  els.list.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'edit') {
      state.editingId = btn.dataset.id;
      render();
      const first = root.querySelector('.wt-edit input[type="text"]');
      if (first) first.focus();
    } else if (btn.dataset.act === 'delete') {
      removeTask(btn.dataset.id);
    }
  });

  els.fab.addEventListener('click', () => {
    if (state.open) { setOpen(false); return; }
    const selection = window.getSelection ? window.getSelection().toString() : '';
    if (selection.trim()) els.title.value = selection.trim().slice(0, 300);
    setOpen(true);
  });

  root.querySelector('[data-act="close"]').addEventListener('click', () => {
    setOpen(false);
    els.fab.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.open) {
      setOpen(false);
      els.fab.focus();
    }
  });

  // Wait for storage before rendering; never overwrite a task the user already added.
  chrome.storage.local.get(STORAGE_KEY).then((data) => {
    const store = data[STORAGE_KEY] || { tasksByDomain: {} };
    if (!state.dirty) state.tasks = (store.tasksByDomain[DOMAIN] || []).slice();
    render();
  });
})();
