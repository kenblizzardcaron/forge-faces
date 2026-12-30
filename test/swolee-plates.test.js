const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

const at = (...lines) => { const w = load(lines); w.tap('A'); w.hold('A', 1100); return w; };
test('225 is two 45s a side, and nothing is logged', () => {
  const w = at('SQUAT 1x5 225'); assert.equal(w.main(), '    45'); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  w.tap('A'); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('sums', () => {
  const sum = (w, ...set) => JSON.stringify(load([...set, 'ROW 1x5']).ctx.plates(w));
  assert.equal(sum(185), '[[45,1],[25,1]]'); assert.equal(sum(50), '[[2.5,1]]'); assert.equal(sum(102.5, '=KG'), '[[25,1],[15,1],[1.25,1]]');
});
test('a weight the plates cannot make lights LAP', () => { const w = at('PRESS 1x5 97.5'); assert.equal(w.main(), '    25'); assert.equal(w.lap, true); });
test('small plates', () => {
  let w = at('PRESS 1x5 50'); assert.equal(w.main(), '     2'); assert.equal(w.pm, true);
  w = at('=KG', 'PRESS 1x5 22.5'); assert.equal(w.main(), '  1 25'); assert.equal(w.pm, false);
});
test('plates in a rest close when it ends', () => {
  const w = load(['SQUAT 2x5 225 9s']); w.tap('A'); w.tap('A'); w.hold('A', 1100); assert.equal(w.main(), '    45');
  w.advance(9000); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('just the bar, and bodyweight', () => {
  assert.equal(at('PRESS 1x5 45').main(), '   bAr'); assert.equal(at('DIPS 1x8').main(), '     8');
});
test('a timed set with a half weight shows no PM on its ready screen', () => {
  const w = load(['PLANK 2x30s 22.5']); w.tap('A'); assert.equal(w.main(), ' 030  '); assert.equal(w.pm, false);
});
