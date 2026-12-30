const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('splitSentences handles lines, punctuation and duplicates', () => {
  assert.deepEqual(
    L.splitSentences('First line.\nSecond line! First line.'),
    ['First line.', 'Second line!']
  );
});

test('summarizeTranscript rejects empty input', () => {
  assert.equal(L.summarizeTranscript('').ok, false);
  assert.equal(L.summarizeTranscript('   \n  ').ok, false);
});

test('summarizeTranscript finds action items', () => {
  const result = L.summarizeTranscript('We need to send the report by Friday.\nSarah will send the draft.');
  assert.equal(result.ok, true);
  assert.equal(result.actionItems.length, 2);
  assert.ok(result.actionItems[0].includes('need to'));
  assert.ok(result.actionItems[1].includes('will send'));
});

test('summarizeTranscript ranks a dated sentence as a key point', () => {
  const result = L.summarizeTranscript('Everything is on track.\nThe launch is on 5 March.');
  assert.equal(result.ok, true);
  assert.ok(result.keyPoints.some((p) => p.includes('launch')));
  assert.ok(result.summary.length > 0);
  assert.ok(result.wordCount > 0);
});

test('summarizeTranscript caps key points and action items', () => {
  const lines = [];
  for (let i = 0; i < 10; i++) lines.push('Item ' + i + ' has a number 123 and a decision.');
  const result = L.summarizeTranscript(lines.join('\n'));
  assert.equal(result.ok, true);
  assert.ok(result.keyPoints.length <= L.MAX_KEY_POINTS);
  assert.ok(result.actionItems.length <= L.MAX_ACTIONS);
});

test('summarizeTranscript returns no action items when none are stated', () => {
  const result = L.summarizeTranscript('The team met and discussed the roadmap.\nEveryone agreed to continue.');
  assert.equal(result.ok, true);
  assert.equal(result.actionItems.length, 0);
});
