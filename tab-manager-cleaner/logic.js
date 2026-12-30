// Pure helpers for tab listing, duplicates and close plans.
(function (root) {
  'use strict';

  function normalizeUrl(url) {
    const raw = String(url || '');
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      parsed.hash = '';
      if (parsed.pathname.length > 1) parsed.pathname = parsed.pathname.replace(/\/+$/, '');
      parsed.hostname = parsed.hostname.toLowerCase();
      return parsed.toString();
    } catch (err) {
      return raw.toLowerCase();
    }
  }

  function domainOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    } catch (err) {
      return 'unknown';
    }
  }

  function groupByDomain(tabs) {
    const groups = {};
    for (const tab of tabs || []) {
      const domain = domainOf(tab.url);
      groups[domain] = (groups[domain] || 0) + 1;
    }
    return groups;
  }

  function duplicateIds(tabs) {
    const seen = new Set();
    const duplicates = new Set();

    for (const tab of tabs || []) {
      if (!tab.url) continue;
      const key = normalizeUrl(tab.url);
      if (seen.has(key)) duplicates.add(tab.id);
      else seen.add(key);
    }

    return duplicates;
  }

  function idsToClose(tabs, options) {
    const opts = options || {};
    const mode = opts.mode || 'none';
    const activeId = opts.activeId != null ? opts.activeId : null;
    const query = String(opts.query || '').trim().toLowerCase();

    if (mode === 'none') return [];

    if (mode === 'duplicates') {
      return Array.from(duplicateIds(tabs));
    }

    if (mode === 'others') {
      if (activeId == null) return (tabs || []).map((tab) => tab.id);
      return (tabs || []).filter((tab) => tab.id !== activeId).map((tab) => tab.id);
    }

    if (mode === 'right') {
      if (activeId == null) return [];
      const index = (tabs || []).findIndex((tab) => tab.id === activeId);
      if (index === -1) return [];
      return (tabs || []).slice(index + 1).map((tab) => tab.id);
    }

    if (mode === 'query') {
      if (!query) return [];
      return (tabs || [])
        .filter((tab) => ((tab.title || '') + ' ' + (tab.url || '')).toLowerCase().includes(query))
        .map((tab) => tab.id);
    }

    return [];
  }

  function sortTabs(tabs, sort) {
    const list = (tabs || []).slice();
    if (sort === 'url') list.sort((a, b) => String(a.url || '').localeCompare(String(b.url || '')));
    else if (sort === 'domain') list.sort((a, b) => domainOf(a.url).localeCompare(domainOf(b.url)) || String(a.title || '').localeCompare(String(b.title || '')));
    else list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    return list;
  }

  function summarizeTabs(tabs) {
    const list = tabs || [];
    return {
      total: list.length,
      domains: groupByDomain(list),
      duplicates: duplicateIds(list).size
    };
  }

  function clipUrl(url, max) {
    const limit = Number.isFinite(max) ? max : 80;
    const value = String(url || '');
    if (value.length <= limit) return value;
    return value.slice(0, Math.max(0, limit - 1)) + '\u2026';
  }

  const api = {
    normalizeUrl: normalizeUrl,
    domainOf: domainOf,
    groupByDomain: groupByDomain,
    duplicateIds: duplicateIds,
    idsToClose: idsToClose,
    sortTabs: sortTabs,
    summarizeTabs: summarizeTabs,
    clipUrl: clipUrl
  };

  root.TabSweepLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
