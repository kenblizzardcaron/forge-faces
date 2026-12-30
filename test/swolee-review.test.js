const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

const run = (line, miss) => { const w = load([line]); w.tap('A'); w.tap('A'); w.advance(9000); if (miss) w.tap('L'); w.tap('A'); w.advance(2000); return w; };
const pages = (w) => { const out = []; while (w.ctx.mode === w.ctx.REVIEW) { out.push(w.main() + '|' + w.day()); w.tap('L'); } return out; };
test('pages through sets, then the earned weight', () => {
  const w = run('SQUAT 2x5 225 9s +5');
  assert.deepEqual(pages(w), [' SQUAT| 1', '225  5| 1', '225  5| 2', ' nE230|  ']);
  assert.equal(w.ctx.mode, w.ctx.PICK); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('a missed rep earns nothing', () => assert.deepEqual(pages(run('SQUAT 2x5 225 9s +5', 1)), [' SQUAT| 1', '225  5| 1', '225  4| 2']));
test('finishing early still reviews what was done', () => {
  const w = load(['SQUAT 3x5 225 9s +5']); w.tap('A'); w.tap('A'); w.advance(9000);
  w.hold('L', 1600); w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' donE '); w.advance(2000);
  assert.deepEqual(pages(w), [' SQUAT| 1', '225  5| 1']);
});
test('then the next day; hold L brings the review back', () => {
  const w = load(['A SQUAT 1x5 225', 'B ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(2000); w.tap('A');
  assert.equal(w.ctx.ex[0].n, 'ROW'); w.advance(2000); w.hold('L', 1600); assert.equal(w.main(), ' SQUAT');
});
test('hold L between exercises opens the menu, not the old review', () => {
  const w = load(['SQUAT 1x5 225 9s', 'ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(9000); assert.equal(w.main(), '   rOW');
  w.hold('L', 1600); assert.equal(w.day(), ' U'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('hold A between exercises keeps the logged sets', () => {
  const w = load(['A SQUAT 1x5 225 9s', 'A ROW 1x8', 'B DIPS 1x8']); w.tap('A'); w.tap('A'); w.advance(9000);
  w.hold('A', 1100); assert.equal(w.main(), '   rOW'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('no workout yet', () => { const w = load(['ROW 1x8']); w.hold('L', 1600); assert.equal(w.main(), 'no LOG'); });
test('a free set after the databank is cleared and the review left does not crash', () => {
  const w = load(['SQUAT 1x5 225', 'ROW 1x5 100']);
  w.tap('A'); w.tap('A'); w.advance(90000); w.tap('A'); w.tap('A');
  assert.equal(w.ctx.mode, w.ctx.REVIEW);
  w.databank.fill(''); w.advance(3000); w.tap('A'); assert.equal(w.ctx.mode, w.ctx.FREE);
  w.tap('A'); w.tap('L'); w.advance(90000); assert.equal(w.main(), ' FrEE '); assert.equal(w.day(), ' 1');
});
