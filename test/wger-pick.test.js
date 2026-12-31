const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');

const TWO = ['A SQUAT 5x5 225', 'A DIPS 3x8', 'B ROW 3x8'];
test('pick shows name and place; L steps and wraps', () => {
  const w = load(TWO.slice(0, 2));
  assert.equal(w.main(), ' SQUAT'); assert.equal(w.day(), ' 1');
  w.tap('L'); assert.equal(w.main(), ' dIPS '); assert.equal(w.day(), ' 2');
  w.tap('L'); assert.equal(w.main(), ' SQUAT');
});
test('a day letter is skipped, and hold A does nothing before the first set', () => { const w = load(TWO.slice(0, 2)); w.hold('A', 1100); assert.equal(w.main(), ' SQUAT'); });
test('formats', () => {
  const { ctx } = load([]);
  assert.equal(ctx.lift(225, 5), '225  5'); assert.equal(ctx.lift(97.5, 12), ' 97 12'); assert.equal(ctx.lift(0, 8), '     8');
  assert.equal(ctx.mss(90), ' 130  '); assert.equal(ctx.mss(615), '1015  ');
});
