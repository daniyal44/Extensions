// Meeting Summarizer popup: paste a transcript, get a local summary and action items.
(function () {
  'use strict';

  const L = window.MeetingSummarizerLogic;
  const KEY = 'meetsummarizer';
  const HISTORY_LIMIT = 5;

  const els = {
    form: document.getElementById('summarize-form'),
    transcript: document.getElementById('transcript'),
    clear: document.getElementById('clear'),
    output: document.getElementById('output-section'),
    summary: document.getElementById('summary'),
    keyPoints: document.getElementById('key-points'),
    actionItems: document.getElementById('action-items'),
    noActions: document.getElementById('no-actions'),
    copySummary: document.getElementById('copy-summary'),
    copyActions: document.getElementById('copy-actions'),
    historyList: document.getElementById('history-list'),
    historyEmpty: document.getElementById('history-empty'),
    historyCount: document.getElementById('history-count'),
    status: document.getElementById('status')
  };

  const state = { history: [], dirty: false };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function save() {
    return chrome.storage.local.set({ [KEY]: { history: state.history } });
  }

  function renderResult(result) {
    els.summary.textContent = result.summary;
    els.keyPoints.textContent = '';
    for (const point of result.keyPoints) {
      const li = document.createElement('li');
      li.textContent = point;
      els.keyPoints.append(li);
    }

    els.actionItems.textContent = '';
    for (const action of result.actionItems) {
      const li = document.createElement('li');
      li.className = 'action';
      li.textContent = action;
      els.actionItems.append(li);
    }
    els.noActions.hidden = result.actionItems.length > 0;
    els.output.hidden = false;
  }

  function renderHistory() {
    els.historyList.textContent = '';
    els.historyCount.textContent = state.history.length ? '(' + state.history.length + ')' : '';
    els.historyEmpty.hidden = state.history.length > 0;

    for (const item of state.history) {
      const li = document.createElement('li');
      li.dataset.id = item.id;
      const title = document.createElement('div');
      title.textContent = item.summary.split(' ').slice(0, 8).join(' ') + (item.summary.split(' ').length > 8 ? '...' : '');
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = new Date(item.createdAt).toLocaleString();
      li.append(title, meta);
      els.historyList.append(li);
    }
  }

  function findItem(id) {
    return state.history.find((item) => item.id === id);
  }

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = L.summarizeTranscript(els.transcript.value);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    renderResult(result);
    state.dirty = true;
    state.history.unshift({
      id: L.newId(),
      createdAt: Date.now(),
      transcript: els.transcript.value,
      summary: result.summary,
      keyPoints: result.keyPoints,
      actionItems: result.actionItems
    });
    state.history = state.history.slice(0, HISTORY_LIMIT);
    save().then(() => {
      renderHistory();
      setStatus('Summary ready.');
    });
  });

  els.clear.addEventListener('click', () => {
    els.transcript.value = '';
    els.output.hidden = true;
    els.keyPoints.textContent = '';
    els.actionItems.textContent = '';
    setStatus('');
    els.transcript.focus();
  });

  els.historyList.addEventListener('click', (event) => {
    const li = event.target.closest('li[data-id]');
    if (!li) return;
    const item = findItem(li.dataset.id);
    if (!item) return;
    els.transcript.value = item.transcript;
    renderResult({
      summary: item.summary,
      keyPoints: item.keyPoints,
      actionItems: item.actionItems
    });
    setStatus('History item loaded.');
  });

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(label + ' copied.');
    } catch (err) {
      setStatus('Copy failed - select and copy manually.');
    }
  }

  els.copySummary.addEventListener('click', () => copyText(els.summary.textContent, 'Summary'));
  els.copyActions.addEventListener('click', () => copyText(els.actionItems.textContent, 'Action items'));

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    // Do not overwrite a summary the user just created (avoids a load/save race).
    if (!state.dirty) state.history = Array.isArray(store.history) ? store.history : [];
    renderHistory();
  });
})();
