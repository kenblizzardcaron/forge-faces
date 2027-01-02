const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load, entries } = require('./wger-helpers');

// One question to the watch; the answer without its length check, which is verified here.
function ask(w, q) {
  const n = w.sent.length; w.connect(true); w.rx(q);
  assert.equal(w.sent.length, n + 1, `one reply to ${q}`);
  const m = /^(.*)~(\d+)\n$/s.exec(String(w.sent[n])); assert.ok(m, `reply ${w.sent[n]}`); assert.equal(m[1].length, +m[2]);
  return m[1];
}
const PUSH = ['PUSHUP 1x23 @2:15', 'PUSHUP 21,20 @2:15', 'PUSHUP 19,17 @2:15'];

test("today's push-ups: three lines run as one exercise and come back whole", () => {
  const w = load(PUSH); assert.equal(w.ctx.ex.length, 1); w.tap('A'); assert.equal(w.main(), '    23');
  const t0 = w.ctx.sec();
  for (let i = 0; i < 5; i++) { w.advance(30000); w.tap('A'); if (i < 4) w.advance(105000); }
  assert.equal(w.main(), ' donE '); assert.equal(ask(w, '?'), 'wger6,1');
  const [i, e, h, n] = ask(w, 'G0').split(',').map(Number);
  assert.equal(i, t0); assert.equal(e - i, 4 * 135 + 30); assert.equal(n, 1);
  assert.equal(h, require('../tools/wger-code').hashOf(entries(PUSH).filter(Boolean)));
  assert.equal(ask(w, 'E00'), '5:23,21,20,19,17');
  assert.equal(ask(w, 'K' + i), 'ok'); assert.equal(ask(w, '?'), 'wger6,0'); assert.equal(w.main(), ' SAVEd');
});
test('a skipped exercise and an early finish are plain in the reply', () => {
  const w = load(['SQUAT 3x5 225', 'BENCH 3x5 135']); w.tap('L'); w.tap('A'); w.tap('A'); w.advance(3000); w.hold('L', 1600); w.tap('A'); assert.equal(ask(w, 'E00'), '3:'); assert.equal(ask(w, 'E01'), '3:5');
});
test('it answers off screen, keeps three, and drops only the one saved', () => {
  const w = load(['DIPS 1x8']); const starts = [];
  for (let k = 0; k < 4; k++) { w.tap('A'); starts.push(w.ctx.startedAt); w.tap('A'); w.advance(5000); w.tap('A'); w.advance(5000); }
  w.setActive(false); assert.equal(ask(w, '?'), 'wger6,3'); ask(w, 'K' + starts[2]); ask(w, 'K' + starts[2]);
  assert.deepEqual([0, 1].map((k) => +ask(w, 'G' + k).split(',')[0]), [starts[1], starts[3]]);
});
test('a new plan loads at once, but never over a workout in progress', () => {
  const w = load(['DIPS 2x8']); w.put(['ROW 2x9 50']); assert.equal(ask(w, 'P'), 'ok'); w.tap('A'); assert.equal(w.main(), ' 50  9');
  w.put(['CURL 1x3']); assert.equal(ask(w, 'P'), 'busy'); assert.equal(w.main(), ' 50  9');
});
test('nonsense gets a no', () => {
  const w = load(['DIPS 1x8']); for (const q of ['', 'G', 'G0', 'E', 'E99', 'E0', 'Z', 'x'.repeat(20)]) assert.equal(ask(w, q), 'no');
});
test('the longest exercise fits one reply', () => {
  const w = load(['PLANK 39x3599s 0s']); w.tap('A'); w.tap('A'); w.advance(3599000 * 39 + 5000); assert.equal(ask(w, 'E00').split(',').length, 39);
});
test('a plan the face cannot read is said, not hidden', () => {
  const w = load(['DIPS 2x8']); w.databank[0] = w.databank[0].slice(0, -1) + '~'; assert.equal(ask(w, 'P'), 'no'); assert.equal(w.main(), ' FrEE ');
});
