// ThreadPeek options: API key, endpoint and model.
(function () {
  'use strict';

  const L = window.ThreadPeekLogic;
  const KEY = 'threadpeek';

  const els = {
    key: document.getElementById('api-key'),
    endpoint: document.getElementById('endpoint'),
    model: document.getElementById('model'),
    save: document.getElementById('save'),
    clear: document.getElementById('clear'),
    status: document.getElementById('status')
  };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    const settings = data[KEY] || {};
    els.key.value = settings.apiKey || '';
    els.endpoint.value = settings.endpoint || 'https://api.openai.com/v1/chat/completions';
    els.model.value = settings.model || 'gpt-4o-mini';
  }

  async function save() {
    const settings = {
      apiKey: els.key.value.trim(),
      endpoint: els.endpoint.value.trim() || 'https://api.openai.com/v1/chat/completions',
      model: els.model.value.trim() || 'gpt-4o-mini'
    };
    await chrome.storage.local.set({ [KEY]: settings });
    setStatus(settings.apiKey ? 'Saved. AI summaries are on.' : 'Saved. Local summaries are on.');
  }

  els.save.addEventListener('click', () => {
    save().then(() => {}).catch(() => setStatus('Could not save settings.'));
  });

  els.clear.addEventListener('click', async () => {
    els.key.value = '';
    const data = await chrome.storage.local.get(KEY);
    const settings = Object.assign({}, data[KEY] || {}, { apiKey: '' });
    await chrome.storage.local.set({ [KEY]: settings });
    setStatus('Cleared. Local mode is on.');
  });

  load().catch(() => setStatus('Could not load settings.'));
})();
