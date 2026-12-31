const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');

test('L pauses a rest and A or L carries on with the same time left', () => {
  for (const b of ['A', 'L']) {
    const w = load(['SQUAT 3x5 225 3:00']); w.tap('A'); w.tap('A'); w.advance(60000);
    assert.equal(w.main(), ' 200  ');
    w.tap('L'); assert.equal(w.main(), ' PAUSE'); assert.equal(w.lap, false);
    w.advance(600000); assert.equal(w.main(), ' PAUSE'); assert.equal(w.beeps.length, 0);
    w.tap(b); assert.equal(w.main(), ' 200  '); assert.equal(w.lap, true);
    w.advance(120000); assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2');
  }
});
test('a pause during a set moves the set clock too', () => {
  const w = load(['DIPS 8,7,6 @2:15']); w.tap('A'); w.advance(20000); w.tap('L'); w.advance(300000); w.tap('L');
  w.advance(10000); w.tap('A'); assert.equal(w.main(), ' 145  ');
});
test('a timed set pauses and still logs its planned seconds', () => {
  const w = load(['PLANK 2x30s 10s']); w.tap('A'); w.tap('A'); w.advance(10000); w.tap('L'); w.advance(90000); w.tap('L');
  assert.equal(w.main(), ' 020  '); w.advance(20000); assert.deepEqual([...w.ctx.ex[0].l[0]], [30, 0]);
});
test('a pause holds off screen', () => {
  const w = load(['SQUAT 3x5 225 3:00']); w.tap('A'); w.tap('A'); w.advance(60000); w.tap('L');
  w.setActive(false); w.advance(600000); w.minute(); w.setActive(true);
  assert.equal(w.main(), ' PAUSE'); assert.equal(w.beeps.length, 0); w.tap('A'); assert.equal(w.main(), ' 200  ');
});
test('holding L asks; L carries on, A finishes', () => {
  const w = load(['SQUAT 3x5 225 3:00']); const name = w.main(); w.hold('L', 1600); assert.equal(w.main(), name);
  w.tap('A'); w.tap('A'); w.hold('L', 1600); assert.equal(w.main(), ' End  ');
  w.tap('L'); assert.equal(w.ctx.mode, w.ctx.REST);
  w.advance(3000); w.hold('L', 1600); w.tap('A'); assert.equal(w.main(), ' donE '); assert.equal(w.day(), ' 1');
  assert.equal(w.ctx.done[0].x[0].l.length, 1);
});
test('finishing with nothing logged starts over', () => {
  const w = load(['SQUAT 3x5 225']); w.tap('A'); w.hold('L', 1600); w.tap('A'); assert.equal(w.ctx.mode, w.ctx.PICK); assert.equal(w.ctx.done.length, 0);
});
