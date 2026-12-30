const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('extractKeywords drops stopwords and respects the limit', () => {
  const keywords = L.extractKeywords(['How to grow your YouTube channel with useful shorts'], 10);
  assert.ok(keywords.includes('grow'));
  assert.ok(keywords.includes('YouTube'));
  assert.ok(!keywords.includes('your'));
  assert.ok(!keywords.includes('with'));
  assert.ok(!keywords.includes('shorts'));
  assert.ok(keywords.length <= 10);
});

test('extractKeywords de-duplicates case-insensitively and keeps order', () => {
  const keywords = L.extractKeywords(['Coffee Coffee coffee Habits'], 10);
  assert.deepEqual(keywords, ['Coffee', 'Habits']);
});

test('normalizeVideoTitles removes blanks, duplicates and caps at 30', () => {
  const titles = L.normalizeVideoTitles(['One', '', 'two', 'ONE', '   ', 'Three']);
  assert.deepEqual(titles, ['One', 'two', 'Three']);

  const many = L.normalizeVideoTitles(Array.from({ length: 40 }, (_, index) => 'Video ' + index));
  assert.equal(many.length, 30);
});

test('buildIdeas returns the requested count with search links', () => {
  const ideas = L.buildIdeas({
    channelTitle: 'Cooking with Sam',
    videoTitles: ['Quick pasta recipes', 'Easy knife skills'],
    count: 5
  });

  assert.equal(ideas.length, 5);
  for (const idea of ideas) {
    assert.ok(idea.title.length > 0);
    assert.ok(idea.hook.length > 0);
    assert.ok(idea.hashtags.includes('#Shorts'));
    assert.ok(idea.searchUrl.startsWith('https://www.youtube.com/results?search_query='));
    assert.ok(decodeURIComponent(idea.searchUrl).includes(idea.title));
  }

  assert.equal(new Set(ideas.map((idea) => idea.title)).size, ideas.length);
});

test('buildIdeas falls back to generic themes when there is no context', () => {
  const ideas = L.buildIdeas({ channelTitle: '', videoTitles: [], count: 4 });
  assert.equal(ideas.length, 4);
  assert.ok(ideas.every((idea) => idea.title.length > 0));
});

test('buildIdeas is deterministic', () => {
  const input = { channelTitle: 'Gaming Daily', videoTitles: ['Best FPS tips'], count: 5 };
  assert.deepEqual(L.buildIdeas(input), L.buildIdeas(input));
});

test('buildIdeas clamps the count between 1 and 10', () => {
  assert.equal(L.buildIdeas({ count: 0 }).length, 1);
  assert.equal(L.buildIdeas({ count: 25 }).length, 10);
});
