const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('cleanArticleText collapses whitespace and trims', () => {
  assert.equal(L.cleanArticleText('  hello \n\n\n world  '), 'hello \n\n world');
  assert.equal(L.cleanArticleText(undefined), '');
});

test('wordCount and readingTime estimate minutes at 200 words per minute', () => {
  const text = 'word '.repeat(450);
  assert.equal(L.wordCount(text), 450);
  assert.equal(L.readingTime(text), 3);
  assert.equal(L.readingTime(''), 1);
});

test('excerpt keeps short text and truncates long text with ellipsis', () => {
  assert.equal(L.excerpt('short text', 280), 'short text');

  const long = 'a'.repeat(500);
  const out = L.excerpt(long, 100);
  assert.ok(out.length <= 100);
  assert.ok(out.endsWith('\u2026'));
});

test('chunkText splits paragraphs on blank lines and drops empties', () => {
  assert.deepEqual(L.chunkText('one\n\ntwo\n\nthree'), ['one', 'two', 'three']);
  assert.deepEqual(L.chunkText('   '), []);
});

test('normalizeSettings clamps font size and width and defaults the theme', () => {
  assert.deepEqual(L.normalizeSettings({ theme: 'dark', fontSize: 999, width: 10 }), {
    theme: 'dark',
    fontSize: 24,
    width: 400
  });
  assert.deepEqual(L.normalizeSettings({ theme: 'neon', fontSize: 'x' }), {
    theme: 'light',
    fontSize: 18,
    width: 800
  });
});

test('themeColors returns distinct light, dark and sepia palettes', () => {
  assert.notDeepEqual(L.themeColors('light'), L.themeColors('dark'));
  assert.notDeepEqual(L.themeColors('dark'), L.themeColors('sepia'));
  assert.equal(L.themeColors('sepia').background, '#f4ecd8');
});
