// Pure summarizer helpers shared by the popup and the node test suite.
(function (root) {
  'use strict';

  const MAX_SENTENCE = 400;
  const MAX_KEY_POINTS = 5;
  const MAX_ACTIONS = 5;

  const ACTION_PATTERN = /\b(need to|needs to|should|must|will|going to|follow[ -]?up|action item|action items|to[ -]do|TODO|i'?ll|we'?ll|let'?s|please send|remember to|send over|ping me)\b/i;
  const KEY_POINT_PATTERN = /\b(decision|decided|decide|budget|launch|deadline|timeline|approve|agreement|agree|plan|next step|risk|blocker|milestone)\b/i;
  const NUMBER_PATTERN = /\d/;

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function cleanSentence(value) {
    return String(value || '')
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-*•>]+/, '')
      .trim()
      .slice(0, MAX_SENTENCE);
  }

  function splitSentences(raw) {
    const text = String(raw || '').replace(/\r/g, '\n');
    const pieces = [];
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const parts = line.split(/(?<=[.!?])\s+/);
      for (const part of parts) {
        const cleaned = cleanSentence(part);
        if (cleaned) pieces.push(cleaned);
      }
    }
    const seen = new Set();
    const unique = [];
    for (const sentence of pieces) {
      const key = sentence.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(sentence);
    }
    return unique;
  }

  function scoreSentence(sentence, index) {
    let score = 0;
    if (index === 0) score += 2;
    if (NUMBER_PATTERN.test(sentence)) score += 2;
    if (KEY_POINT_PATTERN.test(sentence)) score += 3;
    if (ACTION_PATTERN.test(sentence)) score += 1;
    return score;
  }

  // Returns { ok: true, summary, keyPoints, actionItems, wordCount } or { ok: false, error }.
  function summarizeTranscript(raw) {
    const sentences = splitSentences(raw);
    if (!sentences.length) return { ok: false, error: 'Paste a transcript first.' };
    if (sentences.every((s) => s.length < 3)) return { ok: false, error: 'No readable text found.' };

    const scored = sentences.map((s, i) => ({ s: s, i: i, score: scoreSentence(s, i) }));
    const picked = scored
      .slice()
      .sort((a, b) => (b.score - a.score) || (a.i - b.i))
      .slice(0, MAX_KEY_POINTS)
      .sort((a, b) => a.i - b.i)
      .map((x) => x.s);

    const actionItems = [];
    const seenActions = new Set();
    for (const sentence of sentences) {
      if (actionItems.length >= MAX_ACTIONS) break;
      if (!ACTION_PATTERN.test(sentence)) continue;
      const key = sentence.toLowerCase();
      if (seenActions.has(key)) continue;
      seenActions.add(key);
      actionItems.push(sentence);
    }

    return {
      ok: true,
      summary: picked.slice(0, 3).join(' '),
      keyPoints: picked,
      actionItems: actionItems,
      wordCount: String(raw || '').trim().split(/\s+/).filter(Boolean).length
    };
  }

  const api = {
    MAX_SENTENCE: MAX_SENTENCE,
    MAX_KEY_POINTS: MAX_KEY_POINTS,
    MAX_ACTIONS: MAX_ACTIONS,
    newId: newId,
    cleanSentence: cleanSentence,
    splitSentences: splitSentences,
    summarizeTranscript: summarizeTranscript
  };

  root.MeetingSummarizerLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
