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
test('the name shows for a couple of seconds on opening, skipped by a press, and never over a workout', () => {
  const { loadFace } = require('../tools/harness'), { entries } = require('./wger-helpers');
  const w = loadFace('wger-unofficial.js', { databank: entries(['DIPS 2x8 1:00']) }); assert.equal(w.main(), ' WGEr '); assert.equal(w.day(), '  ');
  w.advance(1900); assert.equal(w.main(), ' WGEr '); w.advance(1100); assert.equal(w.main(), ' dIPS ');
  w.setActive(false); w.setActive(true); assert.equal(w.main(), ' WGEr '); w.tap('A'); assert.equal(w.main(), '     8');
  w.setActive(false); w.setActive(true); assert.equal(w.main(), '     8'); w.advance(3000); w.tap('A'); w.setActive(false); w.setActive(true); assert.match(w.main(), /^ 100 /);
});
