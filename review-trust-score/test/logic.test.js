const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const long = (n) => 'Review number ' + n + ' with enough detail to be useful and specific. ' + n;
const review = (rating, date, text, verified) => ({ rating, date, text, verified });

test('normalizeText lowercases and collapses punctuation', () => {
  assert.equal(L.normalizeText('  Great!!!  Product  '), 'great product');
  assert.equal(L.normalizeText('https://example.com/x'), '');
});

test('parseReviewLines handles rated, plain and verified lines', () => {
  const lines = L.parseReviewLines(
    '5|2024-01-01|Great battery life and comfortable to wear.|true\n' +
    'not a review line\n' +
    '4|2024-02-02|Second review with some detail here'
  );

  assert.equal(lines.length, 3);
  assert.equal(lines[0].rating, 5);
  assert.equal(lines[0].date, '2024-01-01');
  assert.equal(lines[0].verified, true);
  assert.equal(lines[0].text, 'Great battery life and comfortable to wear.');
  assert.equal(lines[1].rating, null);
  assert.equal(lines[1].text, 'not a review line');
  assert.equal(lines[2].verified, false);
});

test('scoreReviews returns zero for an empty list', () => {
  const result = L.scoreReviews([]);
  assert.equal(result.score, 0);
  assert.equal(result.label, 'No reviews');
  assert.equal(result.count, 0);
  assert.equal(result.flags.length, 1);
});

test('scoreReviews gives a perfect score to varied verified reviews over time', () => {
  const reviews = [
    review(5, '2024-01-05', long(1), true),
    review(4, '2024-02-10', long(2), true),
    review(5, '2024-03-15', long(3), true),
    review(3, '2024-04-20', long(4), true),
    review(4, '2024-05-25', long(5), true)
  ];
  const result = L.scoreReviews(reviews);

  assert.equal(result.score, 100);
  assert.equal(result.label, 'High trust');
  assert.deepEqual(result.flags, []);
  assert.equal(result.summary.averageRating, 4.2);
  assert.equal(result.summary.verifiedCount, 5);
});

test('scoreReviews penalizes duplicate text once per duplicate', () => {
  const reviews = [
    review(5, '2024-01-05', long(1), true),
    review(4, '2024-02-10', long(2), true),
    review(5, '2024-03-15', long(3), true),
    review(3, '2024-04-20', long(4), true),
    review(4, '2024-05-25', long(4), true)
  ];
  const result = L.scoreReviews(reviews);

  assert.equal(result.score, 92);
  assert.equal(result.summary.duplicateCount, 1);
  assert.ok(result.flags.some((flag) => flag.label === 'Duplicate review text'));
});

test('scoreReviews catches an all-5-star short burst with no verification', () => {
  const reviews = [
    review(5, '2024-01-01', 'Great product', false),
    review(5, '2024-01-01', 'Great product now', false),
    review(5, '2024-01-01', 'Nice one', false),
    review(5, '2024-01-01', 'Good', false),
    review(5, '2024-01-01', 'Works', false),
    review(5, '2024-01-01', 'Best ever', false)
  ];
  const result = L.scoreReviews(reviews);

  assert.equal(result.score, 27);
  assert.equal(result.label, 'Low trust');
  assert.ok(result.flags.length >= 5);
  assert.ok(result.flags.some((flag) => flag.label === 'Reviews clustered in one day'));
});

test('score always equals 100 plus the breakdown sum, clamped', () => {
  const reviews = [
    review(5, '2024-01-01', 'Great product', false),
    review(5, '2024-01-01', 'Great product now', false),
    review(5, '2024-01-02', 'Nice one', false),
    review(1, '2024-06-01', long(9), true),
    review(3, '2024-07-01', long(10), true)
  ];
  const result = L.scoreReviews(reviews);
  const sum = result.breakdown.reduce((total, row) => total + row.points, 0);

  assert.equal(result.score, Math.max(0, Math.min(100, 100 + sum)));
  assert.ok(result.score < 100);
});
