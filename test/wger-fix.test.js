const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');
const log = (w, i = 0) => [...w.ctx.ex[i].l].map((s) => s[0]);

test('hold A fixes the last set while the rest runs on', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.hold('A', 1100);
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 1');
  w.tap('L'); w.tap('L'); assert.equal(w.main(), '225  3'); w.advance(3000); w.tap('A');
  assert.deepEqual(log(w), [3]); assert.equal(w.ctx.mode, w.ctx.REST); assert.equal(w.colon, true);
});
test('reps wrap below 0 to ten over the plan', () => {
  const w = load(['SQUAT 2x5 225']); w.tap('A'); w.tap('A'); w.hold('A', 1100);
  for (const want of [4, 3, 2, 1, 0, 15, 14]) { w.tap('L'); assert.deepEqual(log(w), [want]); }
});
test('the last set can still be fixed on the finished screen', () => {
  const w = load(['DIPS 1x8']); w.tap('A'); w.tap('A'); assert.equal(w.main(), ' donE ');
  w.hold('A', 1100); w.tap('L'); w.advance(3000); w.tap('A');
  assert.equal(w.main(), ' donE '); assert.deepEqual([...w.ctx.done[0].x[0].l].map((s) => s[0]), [7]);
});
test('a max-rep set asks for its count, going up', () => {
  const w = load(['CURL 1x12+ 30', 'ROW 1x5']); w.tap('A'); w.tap('A'); assert.equal(w.ctx.fix, 1);
  w.tap('L'); w.tap('L'); assert.equal(w.main(), ' 30 14'); w.advance(3000); w.tap('A'); assert.deepEqual(log(w), [14]); assert.equal(w.ctx.fix, 0);
});
test('nothing to fix before the first set or on a timed set', () => {
  const w = load(['PLANK 2x9s 9s']); w.hold('A', 1100); assert.equal(w.ctx.fix, 0);
  w.tap('A'); w.tap('A'); w.advance(9000); w.hold('A', 1100); assert.equal(w.ctx.fix, 0);
});
