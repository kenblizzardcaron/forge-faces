const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');
const log = (w, i = 0) => [...w.ctx.ex[i].l].map((s) => s[0]);

test('hold A fixes the last set while the rest runs on', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.hold('A', 1100);
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 1');
  w.tap('L'); w.tap('L'); assert.equal(w.main(), '225  3'); w.advance(3000); w.tap('A'); assert.equal(w.ctx.fix, 3); w.tap('A');
  assert.deepEqual(log(w), [3]); assert.equal(w.ctx.mode, w.ctx.REST); assert.equal(w.colon, true);
});
test('reps stop at 0 and 99, and holding L goes back up without asking to finish', () => {
  const w = load(['SQUAT 2x5 225']); w.tap('A'); w.tap('A'); w.hold('A', 1100);
  for (const want of [4, 3, 2, 1, 0, 0]) { w.tap('L'); assert.deepEqual(log(w), [want]); }
  for (const want of [1, 2]) { w.hold('L', 1600); assert.deepEqual(log(w), [want]); assert.equal(w.ctx.ask, 0); assert.equal(w.ctx.fix, 2); }
});
const weights = (w, i = 0) => [...w.ctx.ex[i].l].map((s) => s[1]);
test('after the reps comes the weight, and the sets still to do follow it', () => {
  const w = load(['BENCH 1x8 135 3x5 18', '>5 1x5 205']); w.tap('A'); w.tap('A'); w.advance(3000); w.tap('A'); w.tap('A'); w.hold('A', 1100); w.advance(3000); w.tap('A');
  w.tap('L'); w.tap('L'); assert.equal(w.main(), '175  5'); w.hold('L', 1600); assert.equal(w.main(), '180  5'); w.advance(3000); w.tap('A');
  assert.equal(w.ctx.fix, 0); assert.deepEqual(weights(w), [135, 180]); assert.deepEqual([...w.ctx.ex[0].w], [135, 185, 180, 180, 205]);
});
test('kilos move by 2.5, and bodyweight never asks for a weight', () => {
  const w = load(['=KG', 'ROW 2x5 100']); w.tap('A'); w.tap('A'); w.hold('A', 1100); w.advance(3000); w.tap('A'); w.tap('L'); assert.deepEqual(weights(w), [97.5]);
  const b = load(['DIPS 2x5']); b.tap('A'); b.tap('A'); b.hold('A', 1100); b.advance(3000); b.tap('A'); assert.equal(b.ctx.fix, 0);
});
test('the last set can still be fixed on the finished screen', () => {
  const w = load(['DIPS 1x8']); w.tap('A'); w.tap('A'); assert.equal(w.main(), ' donE ');
  w.hold('A', 1100); w.tap('L'); w.advance(3000); w.tap('A');
  assert.equal(w.main(), ' donE '); assert.deepEqual([...w.ctx.done[0].x[0].l].map((s) => s[0]), [7]);
});
test('a max-rep set asks for its count, going up', () => {
  const w = load(['CURL 1x12+ 30', 'ROW 1x5']); w.tap('A'); w.tap('A'); assert.equal(w.ctx.fix, 1);
  w.tap('L'); w.tap('L'); assert.equal(w.main(), ' 30 14'); w.hold('L', 1600); assert.equal(w.main(), ' 30 13'); w.tap('L'); w.advance(3000); w.tap('A'); assert.deepEqual(log(w), [14]); assert.equal(w.ctx.fix, 0);
});
test('nothing to fix before the first set or on a timed set', () => {
  const w = load(['PLANK 2x9s 9s']); w.hold('A', 1100); assert.equal(w.ctx.fix, 0);
  w.tap('A'); w.tap('A'); w.advance(9000); w.hold('A', 1100); assert.equal(w.ctx.fix, 0);
});
