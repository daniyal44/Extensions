importScripts('logic.js');

const L = globalThis.ThreadPeekLogic;
const KEY = 'threadpeek';

const DEFAULT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';

async function readSettings() {
  const data = await chrome.storage.local.get(KEY);
  const settings = data[KEY] || {};
  return {
    apiKey: typeof settings.apiKey === 'string' ? settings.apiKey : '',
    endpoint: settings.endpoint || DEFAULT_ENDPOINT,
    model: settings.model || DEFAULT_MODEL
  };
}

async function summarize(message) {
  const settings = await readSettings();
  const text = String(message.text || '');
  const mode = message.mode === 'short' ? 'short' : 'bullets';
  const maxSentences = Math.min(10, Math.max(1, Number(message.maxSentences) || 3));

  if (!text.trim()) return { ok: false, error: 'Paste or load some thread text first.' };

  if (!settings.apiKey) return L.summarizeTranscript(text, { mode: mode, maxSentences: maxSentences });

  try {
    const response = await fetch(settings.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + settings.apiKey
      },
      body: JSON.stringify({
        model: settings.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'Summarize email threads. Return the summary only, no explanations.' },
          {
            role: 'user',
            content: 'Mode: ' + mode + '\nMax sentences: ' + maxSentences + '\n\n' + text
          }
        ]
      })
    });

    if (!response.ok) return { ok: false, error: 'API HTTP ' + response.status };

    const data = await response.json();
    const out = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!out || !out.trim()) return { ok: false, error: 'Empty API response.' };

    return {
      ok: true,
      mode: mode,
      summary: out.trim(),
      keyPoints: [],
      actionItems: [],
      sentenceCount: 0,
      wordCount: 0,
      demo: false
    };
  } catch (err) {
    return { ok: false, error: (err && err.message) || String(err) };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'summarize') {
    summarize(message)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});
