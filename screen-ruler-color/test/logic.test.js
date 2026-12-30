const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('rgbToHex converts and clamps channels', () => {
  assert.equal(L.rgbToHex(255, 0, 0), '#ff0000');
  assert.equal(L.rgbToHex(0, 0, 0), '#000000');
  assert.equal(L.rgbToHex(255, 255, 255), '#ffffff');
  assert.equal(L.rgbToHex(-5, 300, 12.6), '#00ff0d');
});

test('hexToRgb handles 3 and 6 digit hex and rejects invalid input', () => {
  assert.deepEqual(L.hexToRgb('#ff0000'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(L.hexToRgb('#fff'), { r: 255, g: 255, b: 255 });
  assert.equal(L.hexToRgb('xyz'), null);
});

test('normalizeHex lowercases and pads shorthand hex', () => {
  assert.equal(L.normalizeHex('#FFF'), '#ffffff');
  assert.equal(L.normalizeHex('ff0000'), '#ff0000');
  assert.equal(L.normalizeHex('nope'), null);
});

test('parseRgb handles rgb, rgba and alpha percentages', () => {
  assert.deepEqual(L.parseRgb('rgb(1, 2, 3)'), { r: 1, g: 2, b: 3, a: 1 });
  assert.deepEqual(L.parseRgb('rgba(0, 0, 0, 0)'), { r: 0, g: 0, b: 0, a: 0 });
  assert.deepEqual(L.parseRgb('rgba(255, 0, 0, 50%)'), { r: 255, g: 0, b: 0, a: 0.5 });
  assert.equal(L.parseRgb('not a color'), null);
});

test('formatRgb renders a css rgb string', () => {
  assert.equal(L.formatRgb({ r: 1, g: 2, b: 3 }), 'rgb(1, 2, 3)');
});

test('contrastText picks black or white for readability', () => {
  assert.equal(L.contrastText('#ffffff'), '#000000');
  assert.equal(L.contrastText('#000000'), '#ffffff');
  assert.ok(['#000000', '#ffffff'].includes(L.contrastText('#777777')));
});

test('distance computes rounded pixels', () => {
  assert.equal(L.distance(0, 0, 3, 4), 5);
  assert.equal(L.distance(10, 10, 10, 10), 0);
  assert.equal(L.distance(0, 0, -3, -4), 5);
});

test('clamp keeps values inside bounds', () => {
  assert.equal(L.clamp(15, 0, 10), 10);
  assert.equal(L.clamp(-5, 0, 10), 0);
  assert.equal(L.clamp('abc', 0, 10), 0);
  assert.equal(L.clamp(5, 0, 10), 5);
});
