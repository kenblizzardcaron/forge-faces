const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

test('timed sets run by themselves', () => {
  const w = load(['TABATA 2x20s 10s']); w.tap('A');
  assert.equal(w.main(), ' 020  '); assert.equal(w.colon, true); w.tap('L'); assert.equal(w.main(), ' 020  ');
  w.tap('A'); w.advance(20000); assert.equal(w.main(), ' 010  '); assert.equal(w.lap, true);
  w.advance(10000); assert.equal(w.main(), ' 020  '); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  w.advance(20000); assert.equal(w.main(), ' donE '); assert.equal(w.beeps.length, 12);
  assert.deepEqual([...w.ctx.last.x[0].l].map((s) => [...s]), [[20, 0], [20, 0]]);
});
test('A stops a hold early and logs it', () => {
  const w = load(['PLANK 1x60s']); w.tap('A'); w.tap('A'); w.advance(12000); w.tap('A');
  assert.deepEqual([...w.ctx.last.x[0].l[0]], [12, 0]);
});
