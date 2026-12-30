// TabKeeper popup: settings, idle tab actions, and saved sessions.
(function () {
  'use strict';

  const L = window.TabKeeperLogic;
  const KEY = 'tabkeeper';

  const els = {
    badgeCount: document.getElementById('badge-count'),
    enabled: document.getElementById('enabled'),
    idleMin: document.getElementById('idle-min'),
    checkMin: document.getElementById('check-min'),
    snoozeMin: document.getElementById('snooze-min'),
    saveSettings: document.getElementById('save-settings'),
    idleList: document.getElementById('idle-list'),
    idleCount: document.getElementById('idle-count'),
    idleEmpty: document.getElementById('idle-empty'),
    sessionName: document.getElementById('session-name'),
    saveSession: document.getElementById('save-session'),
    sessionList: document.getElementById('session-list'),
    sessionEmpty: document.getElementById('session-empty'),
    status: document.getElementById('status')
  };

  const state = { store: null, idle: [], sessions: [] };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname;
    } catch (err) {
      return '';
    }
  }

  function persist() {
    return chrome.storage.local.set({ [KEY]: state.store });
  }

  function renderSettings() {
    const settings = L.normalizeSettings(state.store.settings);
    els.enabled.checked = settings.enabled;
    els.idleMin.value = String(settings.idleMinutes);
    els.checkMin.value = String(settings.checkMinutes);
    els.snoozeMin.value = String(settings.snoozeMinutes);
  }

  function renderIdle() {
    els.idleList.textContent = '';
    els.idleCount.textContent = state.idle.length ? '(' + state.idle.length + ')' : '';
    els.idleEmpty.hidden = state.idle.length > 0;
    els.badgeCount.textContent = state.idle.length
      ? state.idle.length + ' idle'
      : 'No idle tabs';

    const settings = L.normalizeSettings(state.store.settings);

    for (const tab of state.idle) {
      const li = document.createElement('li');

      const info = document.createElement('div');
      info.className = 'info';
      const title = document.createElement('div');
      title.className = 'title';
      title.textContent = tab.title;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = L.formatAge(tab.idleFor) + ' · ' + hostOf(tab.url);
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'actions';

      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'secondary';
      close.dataset.act = 'close';
      close.dataset.id = String(tab.id);
      close.textContent = 'Close';
      close.setAttribute('aria-label', 'Close ' + tab.title);

      const bookmark = document.createElement('button');
      bookmark.type = 'button';
      bookmark.className = 'secondary';
      bookmark.dataset.act = 'bookmark';
      bookmark.dataset.id = String(tab.id);
      bookmark.textContent = 'Bookmark';
      bookmark.setAttribute('aria-label', 'Bookmark ' + tab.title);

      const snooze = document.createElement('button');
      snooze.type = 'button';
      snooze.className = 'secondary';
      snooze.dataset.act = 'snooze';
      snooze.dataset.id = String(tab.id);
      snooze.textContent = 'Snooze';
      snooze.setAttribute('aria-label', 'Snooze ' + tab.title);

      actions.append(close, bookmark, snooze);
      li.append(info, actions);
      els.idleList.append(li);
    }
  }

  function renderSessions() {
    els.sessionList.textContent = '';
    els.sessionEmpty.hidden = state.sessions.length > 0;

    for (const session of state.sessions) {
      const li = document.createElement('li');

      const info = document.createElement('div');
      info.className = 'info';
      const title = document.createElement('div');
      title.className = 'title';
      title.textContent = session.name;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = session.tabs.length + ' tab(s)';
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'actions';

      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'secondary';
      open.dataset.act = 'open-session';
      open.dataset.id = session.id;
      open.textContent = 'Open';

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'secondary';
      del.dataset.act = 'delete-session';
      del.dataset.id = session.id;
      del.textContent = 'Delete';

      actions.append(open, del);
      li.append(info, actions);
      els.sessionList.append(li);
    }
  }

  function render() {
    renderIdle();
    renderSessions();
  }

  function refresh() {
    state.idle = L.computeIdleTabs(state.store.tabs, Date.now(), state.store.settings, state.store.snoozed);
    state.sessions = state.store.sessions || [];
    render();
  }

  async function bootstrap() {
    const store = await chrome.runtime.sendMessage({ type: 'sync-tabs' });
    state.store = store || {
      tabs: {},
      settings: L.defaultSettings(),
      snoozed: {},
      sessions: []
    };
    renderSettings();
    refresh();
    chrome.runtime.sendMessage({ type: 'refresh' }).catch(() => {});
  }

  els.saveSettings.addEventListener('click', async () => {
    const settings = L.normalizeSettings({
      enabled: els.enabled.checked,
      idleMinutes: Number(els.idleMin.value),
      checkMinutes: Number(els.checkMin.value),
      snoozeMinutes: Number(els.snoozeMin.value)
    });
    state.store.settings = settings;
    await persist();
    renderSettings();
    refresh();
    await chrome.runtime.sendMessage({ type: 'settings-changed' }).catch(() => {});
    setStatus('Settings saved.');
  });

  els.idleList.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const tab = state.idle.find((t) => t.id === id);

    if (btn.dataset.act === 'close') {
      await chrome.tabs.remove(id);
      delete state.store.tabs[id];
      delete state.store.snoozed[id];
      await persist();
      refresh();
      setStatus('Tab closed.');
      return;
    }

    if (btn.dataset.act === 'bookmark') {
      await chrome.bookmarks.create({ url: tab.url, title: 'TabKeeper: ' + tab.title });
      setStatus('Bookmarked: ' + tab.title);
      return;
    }

    if (btn.dataset.act === 'snooze') {
      const settings = L.normalizeSettings(state.store.settings);
      state.store.snoozed[id] = Date.now() + settings.snoozeMinutes * 60000;
      await persist();
      refresh();
      setStatus('Snoozed for ' + settings.snoozeMinutes + ' minutes.');
    }
  });

  els.saveSession.addEventListener('click', async () => {
    const name = els.sessionName.value;
    const tabs = await chrome.tabs.query({});
    const result = L.createSession(name, tabs);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    state.store.sessions = state.store.sessions || [];
    state.store.sessions.push(result.session);
    await persist();
    els.sessionName.value = '';
    refresh();
    setStatus('Session saved: ' + result.session.name + '.');
  });

  els.sessionList.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    const session = (state.store.sessions || []).find((s) => s.id === btn.dataset.id);
    if (!session) return;

    if (btn.dataset.act === 'open-session') {
      for (const tab of session.tabs) await chrome.tabs.create({ url: tab.url });
      setStatus('Opening ' + session.tabs.length + ' tab(s) from "' + session.name + '".');
      return;
    }

    if (btn.dataset.act === 'delete-session') {
      state.store.sessions = (state.store.sessions || []).filter((s) => s.id !== session.id);
      await persist();
      refresh();
      setStatus('Session deleted.');
    }
  });

  bootstrap().catch(() => setStatus('Could not load TabKeeper.'));
})();
