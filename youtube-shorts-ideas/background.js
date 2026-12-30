importScripts('logic.js');

const L = globalThis.ShortIdeaLogic;
const KEY = 'shortidea';

async function readState() {
  const data = await chrome.storage.local.get(KEY);
  const state = data[KEY] || {};
  return {
    cache: state.cache || {},
    settings: Object.assign({ count: 5, ttlMinutes: 30 }, state.settings || {})
  };
}

async function writeState(state) {
  await chrome.storage.local.set({ [KEY]: state });
  return state;
}

async function getIdeas(message) {
  const state = await readState();
  const channelKey = String(message.channelKey || '');
  if (!channelKey) return { ok: false, error: 'Missing channel key.' };

  const cached = state.cache[channelKey];
  if (cached && Array.isArray(cached.ideas) && Date.now() - cached.createdAt < state.settings.ttlMinutes * 60000) {
    return { ok: true, ideas: cached.ideas, cached: true, count: cached.ideas.length };
  }

  const ideas = L.buildIdeas({
    channelTitle: message.channelTitle || '',
    videoTitles: message.videoTitles || [],
    count: state.settings.count
  });

  state.cache[channelKey] = {
    ideas: ideas,
    createdAt: Date.now(),
    channelTitle: message.channelTitle || ''
  };

  await writeState(state);
  return { ok: true, ideas: ideas, cached: false, count: ideas.length };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'get-ideas') {
    getIdeas(message)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});
