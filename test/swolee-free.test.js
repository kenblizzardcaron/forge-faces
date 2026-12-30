const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

test('free lifting counts sets and rests', () => {
  const w = load([]); assert.equal(w.main(), ' FrEE '); assert.equal(w.day(), ' 0');
  w.tap('A'); assert.equal(w.main(), ' 130  '); assert.equal(w.day(), ' 1'); assert.equal(w.lap, true);
  w.advance(90000); assert.equal(w.main(), ' FrEE '); assert.equal(w.day(), ' 1'); assert.equal(w.beeps.length, 4);
  w.tap('L'); assert.equal(w.main(), ' 200  '); assert.equal(w.colon, true);
  w.tap('A'); assert.equal(w.main(), ' 200  '); assert.equal(w.day(), ' 2');
  w.advance(120000); w.hold('L', 1600); assert.equal(w.day(), ' 0');
});
test('every button is safe in a free-lifting rest', () => {
  const w = load([]); w.tap('A'); w.advance(3000);
  w.tap('L'); w.hold('A', 1100); w.hold('L', 1600); assert.equal(w.ctx.mode, w.ctx.REST); assert.equal(w.day(), ' 0');
  w.tap('A'); assert.equal(w.main(), ' FrEE ');
});
test('a line added later is picked up, and the count survives leaving', () => {
  const w = load([]); w.tap('A'); w.advance(90000); w.setActive(false); w.setActive(true); assert.equal(w.day(), ' 1');
  w.databank[0] = 'ROW 3x8'; w.setActive(false); w.setActive(true); assert.equal(w.main(), '   rOW');
});
test('rest length wraps', () => {
  const w = load(['=LB 45 180']); w.tap('L'); assert.equal(w.main(), ' 500  '); w.tap('L'); assert.equal(w.main(), ' 030  ');
});
test('quiet flashes the light', () => {
  const w = load(['=LB 45 90 Q', 'SQUAT 2x5 225 9s']); w.tap('A'); w.tap('A');
  w.advance(6000); assert.equal(w.led, true); w.advance(200); assert.equal(w.led, false);
  w.advance(2800); w.setActive(false); assert.equal(w.led, false); assert.equal(w.beeps.length, 0);
});
test('a rest with a fraction of a second is ignored, so the default stays', () => {
  const w = load(['=LB 45 90.5']); w.tap('A'); assert.equal(w.main(), ' 130  ');
});
