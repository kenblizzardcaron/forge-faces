const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

const P = ['SQUAT 3x5 225 3:00', 'BENCH 1x5 185'];
const open = () => { const w = load(P); w.tap('A'); w.hold('L', 1600); return w; };
test('weight up and down, wrap, close; nothing is logged', () => {
  const w = open(); assert.equal(w.main(), '   225'); assert.equal(w.day(), ' U');
  w.tap('A'); assert.equal(w.main(), '   230'); w.tap('L'); assert.equal(w.day(), ' d'); w.tap('A'); assert.equal(w.main(), '   225');
  w.tap('L'); assert.equal(w.main(), ' nEHt '); w.tap('L'); assert.equal(w.main(), ' End  '); w.tap('L'); assert.equal(w.day(), ' U');
  w.hold('L', 1600); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('kilograms step by 2.5, and weight stops at 0', () => {
  const w = load(['=KG', 'PRESS 1x5 2.5']); w.tap('A'); w.hold('L', 1600); w.tap('A'); assert.equal(w.ctx.ex[0].w, 5);
  w.tap('L'); w.tap('A'); w.tap('A'); w.tap('A'); assert.equal(w.ctx.ex[0].w, 0);
});
test('next exercise', () => { const w = open(); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' bEnCH'); });
test('finishing with nothing logged keeps no workout', () => {
  const w = open(); w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' SQUAT'); assert.equal(w.ctx.last, null);
});
