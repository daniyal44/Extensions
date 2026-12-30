// Pure helpers for reader text cleanup, stats and themes.
(function (root) {
  'use strict';

  function cleanArticleText(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function wordCount(text) {
    return cleanArticleText(text).split(/\s+/).filter(Boolean).length;
  }

  function readingTime(text) {
    return Math.max(1, Math.ceil(wordCount(text) / 200));
  }

  function excerpt(text, max) {
    const limit = Number.isFinite(max) ? max : 280;
    const clean = cleanArticleText(text);
    if (!clean) return '';
    if (clean.length <= limit) return clean;
    return clean.slice(0, Math.max(0, limit - 1)).trimEnd() + '\u2026';
  }

  function chunkText(text) {
    return cleanArticleText(text)
      .split(/\n{2,}/)
      .map((chunk) => chunk.trim())
      .filter(Boolean);
  }

  function normalizeSettings(input) {
    const source = input || {};
    const theme = ['light', 'dark', 'sepia'].includes(source.theme) ? source.theme : 'light';
    const fontSize = Math.min(24, Math.max(14, Number(source.fontSize) || 18));
    const width = Math.min(1200, Math.max(400, Number(source.width) || 800));
    return { theme: theme, fontSize: fontSize, width: width };
  }

  function themeColors(theme) {
    if (theme === 'dark') return { background: '#111318', color: '#e8eaed' };
    if (theme === 'sepia') return { background: '#f4ecd8', color: '#3b2f23' };
    return { background: '#ffffff', color: '#1f2328' };
  }

  const api = {
    cleanArticleText: cleanArticleText,
    wordCount: wordCount,
    readingTime: readingTime,
    excerpt: excerpt,
    chunkText: chunkText,
    normalizeSettings: normalizeSettings,
    themeColors: themeColors
  };

  root.ReaderModeLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
