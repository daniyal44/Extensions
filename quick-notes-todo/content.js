// PageNotes content script: per-site notes and to-dos in a left sidebar.
(() => {
  'use strict';

  if (window.__quickNotesLoaded) return;
  window.__quickNotesLoaded = true;

  const L = window.QuickNotesLogic;
  const KEY = 'quicknotes';
  const DOMAIN = L.domainOf(location.href);
  const SAVE_DELAY = 400;

  const CSS = `
    :host { all: initial; }
    .qn-panel {
      position: fixed; left: 0; top: 0; bottom: 0; width: 320px; max-width: 90vw;
      z-index: 2147483647; display: flex; flex-direction: column;
      background: #fff; color: #1f2328;
      font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      box-shadow: 4px 0 18px rgba(0, 0, 0, 0.22);
      transform: translateX(-100%);
      transition: transform 0.18s ease-out;
    }
    :host([data-open="true"]) .qn-panel { transform: translateX(0); }
    .qn-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid #d0d7de; }
    .qn-head strong { font-size: 14px; }
    .qn-domain { flex: 1; font-size: 11px; color: #57606a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qn-icon { border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 6px; cursor: pointer; }
    .qn-tabs { display: flex; gap: 4px; padding: 8px 12px 0; }
    .qn-tab { flex: 1; padding: 6px; font: inherit; cursor: pointer; background: #f6f8fa; border: 1px solid #d0d7de; border-bottom: 0; border-radius: 6px 6px 0 0; }
    .qn-tab[aria-selected="true"] { background: #fff; font-weight: 600; }
    .qn-pane { padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .qn-pane[hidden] { display: none; }
    .qn-notes { width: 100%; min-height: 220px; padding: 8px; font: inherit; resize: vertical; border: 1px solid #d0d7de; border-radius: 6px; }
    .qn-status { margin: 0; font-size: 11px; color: #57606a; min-height: 14px; }
    .qn-add { display: flex; gap: 6px; }
    .qn-add input { flex: 1; min-width: 0; padding: 6px 8px; font: inherit; border: 1px solid #d0d7de; border-radius: 6px; }
    .qn-add button { padding: 6px 10px; font: inherit; cursor: pointer; border: 1px solid #1f6feb; background: #1f6feb; color: #fff; border-radius: 6px; }
    .qn-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .qn-item { display: flex; align-items: flex-start; gap: 8px; padding: 6px 8px; border: 1px solid #d0d7de; border-radius: 6px; }
    .qn-item.is-done .qn-text { text-decoration: line-through; color: #6e7781; }
    .qn-item .qn-body { flex: 1; min-width: 0; }
    .qn-text { word-break: break-word; }
    .qn-del { border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 6px; cursor: pointer; }
    .qn-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: #57606a; }
    .qn-secondary { padding: 5px 8px; font: inherit; cursor: pointer; border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 6px; }
    .qn-secondary:disabled { cursor: default; opacity: 0.6; }
    .qn-empty { margin: 0; font-size: 12px; color: #57606a; }
    .qn-handle {
      position: fixed; left: 0; top: 50%; transform: translateY(-50%);
      z-index: 2147483647; width: 32px; height: 56px; border: 0; cursor: pointer;
      background: #1f6feb; color: #fff; font-size: 18px; border-radius: 0 8px 8px 0;
      box-shadow: 2px 0 8px rgba(0, 0, 0, 0.25);
    }
    :host([data-open="true"]) .qn-handle { display: none; }
    .qn-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    :focus-visible { outline: 2px solid #1f6feb; outline-offset: 1px; }
  `;

  const TEMPLATE = `
    <div class="qn-panel" id="qn-panel" role="dialog" aria-label="Quick notes and to-dos">
      <div class="qn-head">
        <strong>Quick Notes</strong>
        <span class="qn-domain" id="qn-domain"></span>
        <button class="qn-icon" data-act="close" type="button" aria-label="Close panel">×</button>
      </div>
      <div class="qn-tabs" role="tablist">
        <button class="qn-tab" data-act="tab" data-tab="notes" role="tab" aria-selected="true">Notes</button>
        <button class="qn-tab" data-act="tab" data-tab="todos" role="tab" aria-selected="false">To-do</button>
      </div>
      <div class="qn-pane" data-pane="notes">
        <label class="qn-sr" for="qn-notes">Notes for this site</label>
        <textarea id="qn-notes" class="qn-notes" rows="12" placeholder="Write notes for this site..."></textarea>
        <p class="qn-status" id="qn-status" role="status" aria-live="polite"></p>
      </div>
      <div class="qn-pane" data-pane="todos" hidden>
        <form class="qn-add" id="qn-add-form">
          <label class="qn-sr" for="qn-todo-input">New to-do</label>
          <input id="qn-todo-input" type="text" maxlength="300" placeholder="Add a to-do...">
          <button type="submit">Add</button>
        </form>
        <ul id="qn-todos" class="qn-list" aria-label="To-do list"></ul>
        <p id="qn-todo-empty" class="qn-empty">No to-dos for this site.</p>
        <div class="qn-footer">
          <span id="qn-footer">0 of 0 open</span>
          <button id="qn-clear" class="qn-secondary" type="button">Clear completed</button>
        </div>
        <p class="qn-status" id="qn-status-todos" role="status" aria-live="polite"></p>
      </div>
    </div>
    <button class="qn-handle" data-act="toggle" type="button" aria-expanded="false" aria-controls="qn-panel" aria-label="Open Quick Notes">☰</button>
  `;

  const host = document.createElement('div');
  host.setAttribute('data-quicknotes', 'host');
  host.setAttribute('data-open', 'false');
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + CSS + '</style>' + TEMPLATE;

  const els = {
    domain: root.querySelector('#qn-domain'),
    tabs: root.querySelectorAll('.qn-tab'),
    panes: root.querySelectorAll('.qn-pane'),
    notes: root.querySelector('#qn-notes'),
    status: root.querySelector('#qn-status'),
    statusTodos: root.querySelector('#qn-status-todos'),
    addForm: root.querySelector('#qn-add-form'),
    todoInput: root.querySelector('#qn-todo-input'),
    todoList: root.querySelector('#qn-todos'),
    todoEmpty: root.querySelector('#qn-todo-empty'),
    clear: root.querySelector('#qn-clear'),
    footer: root.querySelector('#qn-footer'),
    handle: root.querySelector('.qn-handle')
  };

  const state = { notes: '', todos: [], tab: 'notes', open: false, saveTimer: null };

  function setStatus(message) {
    els.status.textContent = message || '';
    els.statusTodos.textContent = message || '';
  }

  function setTab(tab) {
    state.tab = tab;
    els.tabs.forEach((tabEl) => tabEl.setAttribute('aria-selected', String(tabEl.dataset.tab === tab)));
    els.panes.forEach((pane) => { pane.hidden = pane.dataset.pane !== tab; });
    if (tab === 'notes') els.notes.focus();
  }

  function renderTodos() {
    els.todoList.textContent = '';
    const counts = L.todoCounts(state.todos);
    els.footer.textContent = counts.open + ' of ' + counts.total + ' open';
    els.todoEmpty.hidden = state.todos.length > 0;
    els.clear.disabled = counts.done === 0;

    for (const todo of state.todos) {
      const li = document.createElement('li');
      li.className = 'qn-item' + (todo.done ? ' is-done' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = todo.done;
      check.setAttribute('aria-label', 'Mark "' + todo.text + '" as ' + (todo.done ? 'not done' : 'done'));
      check.addEventListener('change', () => {
        state.todos = L.toggleTodo(state.todos, todo.id);
        persist().then(renderTodos);
      });

      const body = document.createElement('div');
      body.className = 'qn-body';
      const text = document.createElement('span');
      text.className = 'qn-text';
      text.textContent = todo.text;
      body.append(text);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'qn-del';
      del.dataset.act = 'delete';
      del.dataset.id = todo.id;
      del.textContent = '×';
      del.setAttribute('aria-label', 'Delete "' + todo.text + '"');

      li.append(check, body, del);
      els.todoList.append(li);
    }
  }

  function persist() {
    return chrome.storage.local.get(KEY).then((data) => {
      const store = data[KEY] || { domains: {} };
      store.domains = store.domains || {};
      store.domains[DOMAIN] = { notes: state.notes, todos: state.todos };
      return chrome.storage.local.set({ [KEY]: store });
    });
  }

  function scheduleSave() {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      persist().then(() => setStatus('Saved.'));
    }, SAVE_DELAY);
  }

  function setOpen(open) {
    state.open = open;
    host.setAttribute('data-open', String(open));
    els.handle.setAttribute('aria-expanded', String(open));
    if (open) setTab(state.tab);
  }

  els.handle.addEventListener('click', () => setOpen(!state.open));
  root.querySelector('[data-act="close"]').addEventListener('click', () => setOpen(false));
  els.tabs.forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.tab)));

  els.notes.addEventListener('input', () => {
    state.notes = els.notes.value;
    setStatus('Not saved yet...');
    scheduleSave();
  });

  els.addForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = L.addTodo(state.todos, els.todoInput.value);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    state.todos = result.todos;
    els.todoInput.value = '';
    persist().then(() => {
      renderTodos();
      setStatus('To-do added.');
      els.todoInput.focus();
    });
  });

  els.todoList.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-act="delete"]');
    if (!btn) return;
    state.todos = L.removeTodo(state.todos, btn.dataset.id);
    persist().then(() => {
      renderTodos();
      setStatus('To-do deleted.');
    });
  });

  els.clear.addEventListener('click', () => {
    state.todos = L.clearCompleted(state.todos);
    persist().then(() => {
      renderTodos();
      setStatus('Completed to-dos cleared.');
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.open) setOpen(false);
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message && message.type === 'toggle') setOpen(!state.open);
  });

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || { domains: {} };
    const entry = (store.domains && store.domains[DOMAIN]) || {};
    state.notes = entry.notes || '';
    state.todos = Array.isArray(entry.todos) ? entry.todos : [];
    els.domain.textContent = DOMAIN;
    els.notes.value = state.notes;
    renderTodos();
  });
})();
