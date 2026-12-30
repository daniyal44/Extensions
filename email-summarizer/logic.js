// Pure helpers for extractive email thread summarization.
(function (root) {
  'use strict';

  const STOPWORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'so', 'to', 'of', 'in',
    'on', 'at', 'by', 'for', 'with', 'from', 'as', 'is', 'are', 'was', 'were',
    'be', 'been', 'being', 'it', 'its', 'this', 'that', 'these', 'those', 'i',
    'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my',
    'your', 'our', 'their', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
    'would', 'can', 'could', 'should', 'may', 'might', 'must', 'not', 'no',
    'yes', 'please', 'thanks', 'thank', 'hi', 'hello', 'hey', 'dear', 'regards',
    'best', 'cheers', 'thanks'
  ]);

  const ACTION_PATTERN = /\b(please|can you|could you|need to|action item|deadline|follow ?up|let me know|by (monday|tuesday|wednesday|thursday|friday|monday|tomorrow))\b/i;

  function cleanText(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function splitSentences(text) {
    const cleaned = cleanText(text);
    if (!cleaned) return [];
    const parts = cleaned
      .replace(/\n+/g, ' ')
      .match(/[^.!?]+[.!?]+|[^.!?]+$/g);
    return (parts || []).map((part) => part.trim()).filter(Boolean);
  }

  function tokenize(text) {
    return String(text || '').toLowerCase().match(/[a-z][a-z'-]+/g) || [];
  }

  function scoreSentences(sentences) {
    const frequencies = new Map();
    for (const word of tokenize(sentences.join(' '))) {
      if (STOPWORDS.has(word)) continue;
      frequencies.set(word, (frequencies.get(word) || 0) + 1);
    }

    return sentences.map((sentence, index) => {
      const tokens = tokenize(sentence).filter((word) => !STOPWORDS.has(word));
      let score = 0;
      for (const token of tokens) score += frequencies.get(token) || 0;
      score = score / Math.max(1, Math.sqrt(tokens.length));
      if (index === 0) score += 2;
      if (index === sentences.length - 1 && sentences.length > 3) score += 1;
      return score;
    });
  }

  function summarizeTranscript(text, options) {
    const source = options || {};
    const requested = Number(source.maxSentences);
    const maxSentences = Number.isFinite(requested) ? Math.min(10, Math.max(1, requested)) : 3;
    const mode = source.mode === 'short' ? 'short' : 'bullets';

    const sentences = splitSentences(text);
    if (!sentences.length) {
      return { ok: false, error: 'No text to summarize.' };
    }

    const scores = scoreSentences(sentences);
    const order = sentences
      .map((sentence, index) => index)
      .sort((a, b) => (scores[b] - scores[a]) || (a - b));

    const picked = order.slice(0, maxSentences).sort((a, b) => a - b);
    const pickedSentences = picked.map((index) => sentences[index]);
    const keyPoints = pickedSentences.slice(0, Math.min(3, pickedSentences.length));
    const actionItems = sentences.filter((sentence) => ACTION_PATTERN.test(sentence)).slice(0, 5);

    const summary = mode === 'bullets'
      ? pickedSentences.map((sentence) => '\u2022 ' + sentence).join('\n')
      : pickedSentences.join(' ');

    return {
      ok: true,
      mode: mode,
      summary: summary,
      keyPoints: keyPoints,
      actionItems: actionItems,
      sentenceCount: sentences.length,
      wordCount: tokenize(sentences.join(' ')).length,
      demo: true
    };
  }

  const api = {
    STOPWORDS: STOPWORDS,
    ACTION_PATTERN: ACTION_PATTERN,
    cleanText: cleanText,
    splitSentences: splitSentences,
    tokenize: tokenize,
    scoreSentences: scoreSentences,
    summarizeTranscript: summarizeTranscript
  };

  root.ThreadPeekLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
