const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const THREAD = 'Team, the rocket engine test passed on Tuesday. Please send the report to the client by Friday. The report should include all measurements. Thanks for the quick review.';

test('cleanText collapses whitespace and trims', () => {
  assert.equal(L.cleanText('  hello \n\n world  '), 'hello\n\nworld');
  assert.equal(L.cleanText(undefined), '');
});

test('splitSentences splits on punctuation and drops empties', () => {
  const sentences = L.splitSentences('First one. Second one!\nThird one?');
  assert.deepEqual(sentences, ['First one.', 'Second one!', 'Third one?']);
  assert.deepEqual(L.splitSentences('   '), []);
});

test('summarize returns a summary with capped key points', () => {
  const result = L.summarizeTranscript(THREAD, { mode: 'bullets', maxSentences: 2 });
  assert.equal(result.ok, true);
  assert.ok(result.summary.length > 0);
  assert.ok(result.keyPoints.length <= 2);
  assert.equal(result.sentenceCount, 4);
  assert.ok(result.wordCount > 0);
});

test('bullets mode prefixes every summary line', () => {
  const result = L.summarizeTranscript(THREAD, { mode: 'bullets', maxSentences: 2 });
  const lines = result.summary.split('\n');
  assert.equal(lines.length, 2);
  for (const line of lines) assert.ok(line.startsWith('\u2022 '));
});

test('short mode returns a single paragraph without bullets', () => {
  const result = L.summarizeTranscript(THREAD, { mode: 'short', maxSentences: 3 });
  assert.equal(result.ok, true);
  assert.ok(!result.summary.includes('\u2022'));
  assert.ok(!result.summary.includes('\n'));
  assert.ok(result.summary.length > 0);
});

test('actionItems catch action sentences and stay empty otherwise', () => {
  const withAction = L.summarizeTranscript(THREAD, { mode: 'bullets', maxSentences: 3 });
  assert.ok(withAction.actionItems.some((item) => /please/i.test(item) && /friday/i.test(item)));

  const plain = L.summarizeTranscript('The meeting is on Monday. Lunch is at noon.', { mode: 'bullets', maxSentences: 2 });
  assert.deepEqual(plain.actionItems, []);
});

test('summarize rejects empty input', () => {
  const result = L.summarizeTranscript('   \n  ', { mode: 'bullets' });
  assert.equal(result.ok, false);
  assert.ok(result.error);
});

test('summarize is deterministic', () => {
  assert.deepEqual(
    L.summarizeTranscript(THREAD, { mode: 'bullets', maxSentences: 2 }),
    L.summarizeTranscript(THREAD, { mode: 'bullets', maxSentences: 2 })
  );
});
