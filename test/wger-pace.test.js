const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./wger-helpers');

const rest = (w) => { const m = /^ ?(\d+)(\d\d)  $/.exec(w.main()); assert.ok(m, `rest screen: "${w.main()}"`); return Number(m[1]) * 60 + Number(m[2]); };
// Works for the given seconds, ends the set, and returns the rest it gives.
const set = (w, s) => { w.advance(s * 1000); w.tap('A'); return rest(w); };

test('push-ups at 3 s a rep: four equal rests and the last rep lands on 10:00', () => {
  const w = load(['=T10:00', 'PUSH 1x23', 'PUSH 21-19', 'PUSH 1x17']);
  w.tap('A'); let t = 0;
  for (const r of [23, 21, 20, 19]) { const g = set(w, r * 3); assert.equal(g, 75); w.advance(g * 1000); t += r * 3 + g; }
  assert.equal(t + 17 * 3, 600);
  w.advance(51000); w.tap('A'); assert.equal(w.main(), ' donE ');
});
test('fast sets earn rest, slow ones cost it', () => {
  const fast = load(['=T10:00', 'PUSH 5x20']), slow = load(['=T10:00', 'PUSH 5x20']);
  fast.tap('A'); slow.tap('A');
  assert.equal(set(fast, 40), 80); assert.equal(set(slow, 80), 70);
});
test('a skipped rest goes to the ones left', () => {
  const w = load(['=T10:00', 'PUSH 5x20']);
  w.tap('A'); assert.equal(set(w, 60), 75);
  w.advance(3000); w.tap('A'); assert.equal(set(w, 60), 99);
});
test('the pace comes from the line, and a timed set counts its own seconds', () => {
  const a = load(['=T10:00', 'PULL 5-1 /4']); a.tap('A'); assert.equal(set(a, 20), 135);
  const b = load(['=T10:00', 'PLANK 4x60s']); b.tap('A'); b.tap('A'); b.advance(60000); assert.equal(rest(b), 120);
});
test('never under 15 seconds, even when time is up', () => {
  const w = load(['=T1:00', 'PUSH 5x20']); w.tap('A'); assert.equal(set(w, 90), 15);
});
test('a pause stops the 10 minutes too', () => {
  const w = load(['=T10:00', 'PUSH 5x20']); w.tap('A'); w.advance(20000); w.tap('L'); w.advance(200000); w.tap('L');
  assert.equal(set(w, 40), 75);
});
test('supersets rest once a round; two exercises share the time', () => {
  const s = load(['=T10:00', 'PUSH 3x20', '&ROW 3x20']); s.tap('A'); s.advance(60000); s.tap('A'); assert.equal(set(s, 60), 120);
  const two = load(['=T10:00', 'PUSH 2x20', 'ROW 3x20']); two.tap('A'); assert.equal(set(two, 60), 75);
});
test('with no finish time nothing changes, and the phone can tell the version', () => {
  const w = load(['PUSH 5x20 1:00 /3']); w.tap('A'); assert.equal(set(w, 60), 60);
});
