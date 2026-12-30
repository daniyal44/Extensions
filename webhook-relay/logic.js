// Pure helpers for webhook events, filtering and replay.
(function (root) {
  'use strict';

  function parseHeaders(text) {
    const headers = {};
    for (const line of String(text || '').split(/\r?\n/)) {
      if (!line.trim()) continue;
      const index = line.indexOf(':');
      if (index === -1) continue;
      const key = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim();
      if (key) headers[key] = value;
    }
    return headers;
  }

  function parseBody(body) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body == null ? '' : body);
    if (!raw.trim()) return { raw: '', value: null, isJson: false };
    try {
      return { raw: raw, value: JSON.parse(raw), isJson: true };
    } catch (err) {
      return { raw: raw, value: null, isJson: false };
    }
  }

  function extractAction(body) {
    if (body == null) return '';
    let value = body;
    if (typeof value === 'string') {
      try {
        value = JSON.parse(value);
      } catch (err) {
        return '';
      }
    }
    if (!value || typeof value !== 'object') return '';
    const candidate = value.action || value.type || value.event || value.name;
    return typeof candidate === 'string' ? candidate : '';
  }

  function byteLength(value) {
    const str = String(value == null ? '' : value);
    return unescape(encodeURIComponent(str)).length;
  }

  function buildEvent(input) {
    const source = input || {};
    const parsed = parseBody(source.body);
    const now = new Date().toISOString();

    return {
      id: 'evt_' + now.replace(/[^0-9]/g, '') + '_' + Math.random().toString(36).slice(2, 8),
      receivedAt: now,
      method: String(source.method || 'POST').toUpperCase(),
      path: source.path || '/',
      headers: source.headers || {},
      body: parsed.value,
      rawBody: parsed.raw,
      isJson: parsed.isJson,
      action: extractAction(parsed.value),
      size: byteLength(parsed.raw)
    };
  }

  function replayEvent(event) {
    if (!event) return { ok: false, error: 'Missing event.' };
    return {
      ok: true,
      replayedAt: new Date().toISOString(),
      originalId: event.id,
      path: event.path,
      method: event.method,
      action: event.action || extractAction(event.body),
      payload: event.body,
      result: { status: 200, note: 'Replay processed' }
    };
  }

  function filterEvents(events, filters) {
    const source = filters || {};
    const path = String(source.path || '').trim().toLowerCase();
    const action = String(source.action || '').trim().toLowerCase();

    return (events || []).filter((event) => {
      const pathMatch = !path || String(event.path || '').toLowerCase().includes(path);
      const actionMatch = !action || String(event.action || '').toLowerCase().includes(action);
      return pathMatch && actionMatch;
    });
  }

  function sortEvents(events) {
    return (events || []).slice().sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
  }

  function computeStats(events) {
    const list = events || [];
    const byAction = {};
    for (const event of list) {
      const key = event.action || '(none)';
      byAction[key] = (byAction[key] || 0) + 1;
    }
    let lastEventAt = null;
    for (const event of list) {
      if (!lastEventAt || Date.parse(event.receivedAt) > Date.parse(lastEventAt)) lastEventAt = event.receivedAt;
    }
    return { total: list.length, byAction: byAction, lastEventAt: lastEventAt };
  }

  function formatBytes(value) {
    const n = Number(value) || 0;
    if (n < 1024) return n + ' B';
    return (n / 1024).toFixed(1) + ' KB';
  }

  const api = {
    parseHeaders: parseHeaders,
    parseBody: parseBody,
    extractAction: extractAction,
    buildEvent: buildEvent,
    replayEvent: replayEvent,
    filterEvents: filterEvents,
    sortEvents: sortEvents,
    computeStats: computeStats,
    formatBytes: formatBytes
  };

  root.WebhookRelayLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
