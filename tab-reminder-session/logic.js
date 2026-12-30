// Pure helpers shared by the popup, the service worker and the node tests.
(function (root) {
  'use strict';

  function defaultSettings() {
    return { enabled: true, idleMinutes: 60, checkMinutes: 5, snoozeMinutes: 30, notify: true };
  }

  function clamp(value, min, max, fallback) {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }

  function normalizeSettings(settings) {
    const base = defaultSettings();
    const source = settings || {};
    return {
      enabled: source.enabled === undefined ? base.enabled : Boolean(source.enabled),
      idleMinutes: clamp(Number(source.idleMinutes), 1, 10080, base.idleMinutes),
      checkMinutes: clamp(Number(source.checkMinutes), 1, 10080, base.checkMinutes),
      snoozeMinutes: clamp(Number(source.snoozeMinutes), 1, 10080, base.snoozeMinutes),
      notify: source.notify === undefined ? base.notify : Boolean(source.notify)
    };
  }

  function isIdle(tab, now, idleMinutes) {
    if (!tab || !tab.url) return false;
    const last = Number(tab.lastActive);
    if (!last) return false;
    return now - last >= idleMinutes * 60000;
  }

  function computeIdleTabs(tabs, now, settings, snoozed) {
    const settings_ = normalizeSettings(settings);
    const snoozedMap = snoozed || {};
    return Object.keys(tabs || {}).map((key) => ({ id: Number(key), tab: tabs[key] }))
      .filter((entry) => {
        const snoozeUntil = Number(snoozedMap[entry.id] || 0);
        if (snoozeUntil > now) return false;
        return isIdle(entry.tab, now, settings_.idleMinutes);
      })
      .map((entry) => ({
        id: entry.id,
        url: entry.tab.url,
        title: entry.tab.title || entry.tab.url,
        lastActive: entry.tab.lastActive,
        idleFor: Math.max(0, now - Number(entry.tab.lastActive))
      }));
  }

  function formatAge(ms) {
    if (!Number.isFinite(ms) || ms < 0) return 'just now';
    const minutes = Math.floor(ms / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return minutes + 'm ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + 'h ago';
    return Math.floor(hours / 24) + 'd ago';
  }

  function createSession(name, tabs) {
    const clean = String(name || '').trim().slice(0, 60);
    if (!clean) return { ok: false, error: 'Session name is required.' };
    const entries = (tabs || []).filter((tab) => tab && tab.url).map((tab) => ({
      url: tab.url,
      title: tab.title || tab.url
    }));
    if (!entries.length) return { ok: false, error: 'There are no tabs to save.' };

    const seen = new Set();
    const unique = [];
    for (const entry of entries) {
      if (seen.has(entry.url)) continue;
      seen.add(entry.url);
      unique.push(entry);
    }
    return { ok: true, session: { id: 's_' + Date.now().toString(36), name: clean, createdAt: Date.now(), tabs: unique } };
  }

  const api = {
    defaultSettings: defaultSettings,
    normalizeSettings: normalizeSettings,
    isIdle: isIdle,
    computeIdleTabs: computeIdleTabs,
    formatAge: formatAge,
    createSession: createSession
  };

  root.TabKeeperLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
