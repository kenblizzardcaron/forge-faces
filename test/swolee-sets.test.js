const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

const PLAN = ['SQUAT 2x5 225 3:00', 'BENCH 1x5 97.5'];
test('log, rest, next set', () => {
  const w = load(PLAN); w.tap('A');
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 1'); assert.equal(w.lap, false);
  w.tap('A');
  assert.equal(w.main(), ' 300  '); assert.equal(w.day(), ' 2'); assert.equal(w.lap, true); assert.equal(w.colon, true);
  w.advance(1000); assert.equal(w.main(), ' 259  ');
  w.advance(179000);
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  assert.deepEqual(w.beeps.map((b) => b.kind), ['short', 'short', 'short', 'beep']);
});
test('L takes reps off and wraps', () => {
  const w = load(PLAN); w.tap('A');
  for (const want of ['225  4', '225  3', '225  2', '225  1', '225  0', '225 15', '225 14']) { w.tap('L'); assert.equal(w.main(), want); }
});
test('max-rep last set counts up', () => {
  const w = load(['CURL 1x12+ 30']); w.tap('A'); w.tap('L'); assert.equal(w.main(), ' 30 13');
  for (let i = 0; i < 10; i++) w.tap('L');
  assert.equal(w.main(), ' 30  0');
});
test('a second press right after logging keeps the rest', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.advance(1000); w.tap('A'); assert.equal(w.ctx.mode, w.ctx.REST);
  w.advance(1000); w.tap('A'); assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2');
});
test('L in a rest fixes the set just logged', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.tap('L');
  assert.equal(w.main(), '225  4'); assert.deepEqual([...w.ctx.ex[0].l[0]], [4, 225]);
  w.advance(2000); assert.equal(w.main(), ' 258  ');
});
test('a second read twice beeps once', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.ctx.cue(3); w.ctx.cue(3); assert.equal(w.beeps.length, 1);
});
test('next exercise after the last rest, then done', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.advance(180000); w.tap('A'); w.advance(180000);
  assert.equal(w.main(), ' bEnCH'); w.tap('A'); assert.equal(w.main(), ' 97  5'); assert.equal(w.pm, true);
  w.tap('A'); assert.equal(w.main(), ' donE ');
});
test('each set starts at its own planned reps', () => {
  const w = load(['DIPS 8,7,6 9s']); w.tap('A'); w.tap('A'); w.advance(9000); assert.equal(w.main(), '     7');
  w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); w.advance(3000); w.tap('A'); assert.equal(w.main(), '     6');
});
