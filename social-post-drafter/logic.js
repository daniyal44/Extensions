// Pure helpers for post rewriting and hashtag generation.
(function (root) {
  'use strict';

  const MODES = {
    formal: 'Formal tone',
    hashtags: 'Add hashtags',
    rephrase: 'Rephrase for clarity',
    shorten: 'Shorten'
  };

  const PLATFORMS = {
    linkedin: { name: 'LinkedIn', selectors: ['div.feed-shared-update-update textarea', 'div[role="textbox"][contenteditable="true"]'] },
    x: { name: 'X / Twitter', selectors: ['[data-testid="tweetTextarea"]', 'div[role="textbox"][contenteditable="true"]'] },
    facebook: { name: 'Facebook', selectors: ['div[role="textbox"][contenteditable="true"]'] }
  };

  const FILLER_WORDS = ['very', 'really', 'actually', 'pretty', 'just', 'maybe', 'quite', 'basically'];

  const CONTRACTIONS = {
    "don't": 'do not',
    "can't": 'cannot',
    "won't": 'will not',
    "it's": 'it is',
    "we're": 'we are',
    "i'm": 'i am',
    "you're": 'you are',
    "isn't": 'is not',
    "aren't": 'are not',
    "doesn't": 'does not',
    "didn't": 'did not',
    "haven't": 'have not'
  };

  const STOPWORDS = new Set([
    'the', 'and', 'with', 'this', 'that', 'from', 'have', 'has', 'our', 'your', 'you',
    'are', 'for', 'not', 'but', 'all', 'can', 'will', 'just', 'get', 'got', 'make',
    'like', 'they', 'them', 'its', 'it\'s', 'were', 'was', 'been', 'into', 'over',
    'after', 'before', 'than', 'then', 'now', 'here', 'there'
  ]);

  function detectPlatform(hostname) {
    const host = String(hostname || '').toLowerCase();
    if (host.includes('linkedin.com')) return 'linkedin';
    if (host.includes('twitter.com') || host.includes('x.com')) return 'x';
    if (host.includes('facebook.com')) return 'facebook';
    return 'other';
  }

  function expandContractions(text) {
    let result = String(text || '');
    for (const [from, to] of Object.entries(CONTRACTIONS)) {
      result = result.replace(new RegExp(from.replace(/'/g, "\\'"), 'g'), to);
    }
    return result;
  }

  function hashtagsFromText(text, max) {
    const limit = Number.isFinite(max) ? max : 3;
    const words = String(text || '').match(/[A-Za-z][A-Za-z0-9]{2,}/g) || [];
    const seen = new Set();
    const tags = [];
    for (const word of words) {
      const key = word.toLowerCase();
      if (STOPWORDS.has(key) || seen.has(key)) continue;
      seen.add(key);
      tags.push('#' + word);
      if (tags.length >= limit) break;
    }
    return tags;
  }

  function shortenText(text, limit) {
    const max = Number.isFinite(limit) ? limit : 280;
    const source = String(text || '').trim();
    if (!source) return '';

    const sentences = source.split(/(?<=[.!?])\s+/).filter(Boolean);
    const chosen = [];
    let length = 0;

    for (const sentence of sentences) {
      if (chosen.length > 0 && length + sentence.length + 1 > max) break;
      chosen.push(sentence);
      length += sentence.length + 1;
      if (length >= max) break;
    }

    if (chosen.length === 0) {
      return source.length <= max ? source : source.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
    }

    return chosen.join(' ');
  }

  function demoEnhance(text, mode) {
    const source = String(text || '').trim();
    if (!source) return { ok: false, error: 'Write or select some text first.' };

    const normalizedMode = MODES[mode] ? mode : 'rephrase';
    let result = source;

    if (normalizedMode === 'hashtags') {
      const tags = hashtagsFromText(source, 3);
      result = source + (tags.length ? '\n\n' + tags.join(' ') : '\n\n#Posting');
    } else if (normalizedMode === 'formal') {
      result = expandContractions(source);
    } else if (normalizedMode === 'shorten') {
      result = shortenText(source, 280);
    } else {
      let cleaned = source;
      for (const word of FILLER_WORDS) {
        cleaned = cleaned.replace(new RegExp('\\b' + word + '\\b', 'gi'), '');
      }
      cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
      result = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      if (!/[.!?]$/.test(result)) result += '.';
    }

    return { ok: true, text: result, mode: normalizedMode, demo: true, chars: result.length };
  }

  const api = {
    MODES: MODES,
    PLATFORMS: PLATFORMS,
    FILLER_WORDS: FILLER_WORDS,
    detectPlatform: detectPlatform,
    expandContractions: expandContractions,
    hashtagsFromText: hashtagsFromText,
    shortenText: shortenText,
    demoEnhance: demoEnhance
  };

  root.PostGenieLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
