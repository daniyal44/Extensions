// Pure helpers for Shorts idea generation.
(function (root) {
  'use strict';

  const STOPWORDS = new Set([
    'the', 'and', 'with', 'your', 'you', 'for', 'our', 'this', 'that', 'from',
    'video', 'videos', 'shorts', 'channel', 'about', 'more', 'new', 'here',
    'click', 'watch', 'check', 'out', 'via', 'onto', 'into', 'over', 'after',
    'before', 'than', 'then', 'just', 'how', 'what', 'why', 'will', 'can',
    'are', 'was', 'were', 'been', 'is', 'are', 'it', 'its', 'as', 'at', 'by',
    'or', 'if', 'so', 'we', 'they', 'my', 'me', 'us', 'all', 'any', 'some'
  ]);

  const STYLES = [
    (keyword) => ({
      title: '3 quick ways to ' + keyword,
      hook: 'Fast, practical tips you can use today.',
      format: 'List'
    }),
    (keyword) => ({
      title: 'How to ' + keyword + ' in 60 seconds',
      hook: 'One simple method, step by step.',
      format: 'Tutorial'
    }),
    (keyword) => ({
      title: keyword + ' mistakes to avoid',
      hook: 'Avoid these before you start.',
      format: 'Mistakes'
    }),
    (keyword) => ({
      title: keyword + ' tips for beginners',
      hook: 'Start here if you are new.',
      format: 'Beginner guide'
    }),
    (keyword) => ({
      title: 'I tried ' + keyword + ' for 7 days',
      hook: 'What happened and whether it was worth it.',
      format: 'Challenge'
    })
  ];

  function normalizeTitle(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function extractKeywords(texts, max) {
    const limit = Number.isFinite(max) ? max : 8;
    const source = (texts || []).map(normalizeTitle).filter(Boolean).join(' ');
    const words = source.match(/[A-Za-z][A-Za-z0-9&'-]{2,}/g) || [];
    const seen = new Set();
    const keywords = [];

    for (const raw of words) {
      const key = raw.toLowerCase();
      if (STOPWORDS.has(key) || seen.has(key)) continue;
      seen.add(key);
      keywords.push(raw);
      if (keywords.length >= limit) break;
    }

    return keywords;
  }

  function normalizeVideoTitles(titles) {
    const seen = new Set();
    const out = [];
    for (const raw of titles || []) {
      const title = normalizeTitle(raw);
      if (!title) continue;
      const key = title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(title);
    }
    return out.slice(0, 30);
  }

  function buildIdeas(options) {
    const source = options || {};
    const requested = Number(source.count);
    const base = Number.isFinite(requested) ? Math.max(1, requested) : 5;
    const count = Math.min(10, base);
    const titles = normalizeVideoTitles(source.videoTitles);
    const channelTitle = normalizeTitle(source.channelTitle);
    const keywords = extractKeywords([channelTitle, ...titles], 10);
    const themes = keywords.length ? keywords : ['content', 'shorts', 'tips'];

    const ideas = [];
    const seen = new Set();

    for (let i = 0; ideas.length < count; i++) {
      const keyword = themes[i % themes.length];
      const style = STYLES[i % STYLES.length];
      const built = style(keyword);
      if (seen.has(built.title)) continue;
      seen.add(built.title);

      const tag = '#' + keyword.replace(/[^A-Za-z0-9]/g, '');
      const hashtags = ['#Shorts'];
      if (tag.length > 1) hashtags.push(tag);

      ideas.push({
        id: 'idea_' + (i + 1),
        title: built.title,
        hook: built.hook,
        format: built.format,
        hashtags: hashtags,
        searchUrl: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(built.title)
      });
    }

    return ideas;
  }

  const api = {
    STYLES: STYLES,
    extractKeywords: extractKeywords,
    normalizeVideoTitles: normalizeVideoTitles,
    buildIdeas: buildIdeas
  };

  root.ShortIdeaLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
