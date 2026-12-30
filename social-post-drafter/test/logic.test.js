const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('detectPlatform maps common social hosts', () => {
  assert.equal(L.detectPlatform('www.linkedin.com'), 'linkedin');
  assert.equal(L.detectPlatform('x.com'), 'x');
  assert.equal(L.detectPlatform('twitter.com'), 'x');
  assert.equal(L.detectPlatform('www.facebook.com'), 'facebook');
  assert.equal(L.detectPlatform('example.com'), 'other');
});

test('hashtagsFromText returns unique non-stopword hashtags', () => {
  const tags = L.hashtagsFromText('Launching our new app today with the team', 3);
  assert.equal(tags.length, 3);
  for (const tag of tags) {
    assert.ok(tag.startsWith('#'));
    assert.ok(!['our', 'with', 'the'].includes(tag.slice(1).toLowerCase()));
  }
  assert.equal(new Set(tags.map((t) => t.toLowerCase())).size, tags.length);
});

test('demoEnhance hashtags keeps the source and appends tags', () => {
  const result = L.demoEnhance('Launching our new app today', 'hashtags');
  assert.equal(result.ok, true);
  assert.equal(result.demo, true);
  assert.ok(result.text.startsWith('Launching our new app today'));
  assert.ok(result.text.includes('#'));
});

test('demoEnhance formal expands contractions', () => {
  const result = L.demoEnhance("I don't like it", 'formal');
  assert.equal(result.ok, true);
  assert.ok(result.text.includes('do not'));
  assert.ok(!result.text.includes("don't"));
});

test('demoEnhance rephrase removes filler words and punctuates', () => {
  const result = L.demoEnhance('This is really very good, I just love it', 'rephrase');
  assert.equal(result.ok, true);
  assert.ok(!result.text.includes('really'));
  assert.ok(!result.text.includes('very'));
  assert.ok(!result.text.includes('just'));
  assert.ok(/[.!?]$/.test(result.text));
});

test('demoEnhance shorten keeps the output within a limit', () => {
  const longText = 'First sentence here. Second sentence is a bit longer but still fine. Third sentence follows. Fourth one wraps it up.';
  const result = L.demoEnhance(longText, 'shorten');
  assert.equal(result.ok, true);
  assert.ok(result.text.length <= 280);
  assert.ok(result.text.length > 0);
});

test('demoEnhance rejects empty input', () => {
  const result = L.demoEnhance('   ', 'rephrase');
  assert.equal(result.ok, false);
  assert.ok(result.error);
});
