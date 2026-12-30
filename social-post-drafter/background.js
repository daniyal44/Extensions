importScripts('logic.js');

const L = globalThis.PostGenieLogic;
const KEY = 'postgenie';

const DEFAULT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';

async function readSettings() {
  const data = await chrome.storage.local.get(KEY);
  const settings = data[KEY] || {};
  return {
    apiKey: typeof settings.apiKey === 'string' ? settings.apiKey : '',
    endpoint: settings.endpoint || DEFAULT_ENDPOINT,
    model: settings.model || DEFAULT_MODEL,
    defaultMode: L.MODES[settings.defaultMode] ? settings.defaultMode : 'rephrase'
  };
}

async function enhance(message) {
  const settings = await readSettings();
  const text = String(message.text || '');
  const mode = L.MODES[message.mode] ? message.mode : settings.defaultMode;

  if (!text.trim()) return { ok: false, error: 'Write or select some text first.' };

  if (!settings.apiKey) return L.demoEnhance(text, mode);

  try {
    const response = await fetch(settings.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + settings.apiKey
      },
      body: JSON.stringify({
        model: settings.model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: 'You edit social media posts. Return only the post text, no explanations.' },
          { role: 'user', content: 'Mode: ' + mode + '\n\n' + text }
        ]
      })
    });

    if (!response.ok) return { ok: false, error: 'API HTTP ' + response.status };

    const data = await response.json();
    const out = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!out || !out.trim()) return { ok: false, error: 'Empty API response.' };

    return { ok: true, text: out.trim(), demo: false, mode: mode };
  } catch (err) {
    return { ok: false, error: (err && err.message) || String(err) };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'enhance') {
    enhance(message)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});
