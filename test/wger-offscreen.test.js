const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');

const MIN = 1 << 8;
test('a rest that ends off screen beeps once, at the minute', () => {
  const w = load(['SQUAT 2x5 225 3:00']); assert.equal(w.subscribed(MIN), false);
  w.tap('A'); w.tap('A'); assert.equal(w.subscribed(MIN), true);
  w.setActive(false); w.advance(200000); assert.equal(w.beeps.length, 0);
  w.minute(); w.minute(); assert.equal(w.beeps.length, 1); assert.equal(w.subscribed(MIN), false);
  w.setActive(true); w.advance(3000); assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2');
});
test('a timed run keeps its place off screen', () => {
  const w = load(['TABATA 8x20s 10s']); w.tap('A'); w.tap('A');
  w.setActive(false); w.advance(65000); w.setActive(true); assert.equal(w.main(), ' 015  '); assert.equal(w.day(), ' 3');
  w.setActive(false); w.advance(165000); w.setActive(true); w.advance(3000); assert.equal(w.main(), ' donE '); assert.equal(w.ctx.done[0].x[0].l.length, 8);
});
test('an edit mid-workout waits', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.put(['ROW 3x8']);
  w.setActive(false); w.setActive(true); w.advance(3000); assert.equal(w.ctx.ex[0].n, 'SQUAT');
});
test('an edit before the first set shows on return', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.put(['ROW 3x8']); w.setActive(false); w.setActive(true); w.advance(3000); assert.equal(w.main(), '   rOW');
});
test('a reboot starts over from the databank', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.reboot(); w.advance(3000); assert.equal(w.main(), ' SQUAT'); assert.equal(w.ctx.ex[0].l.length, 0);
});
