const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./wger-helpers');

// Advances a second at a time and notes what sounded: s short, L long.
const listen = (w, n) => { let s = ''; for (let i = 0; i < n; i++) { const a = w.beeps.length; w.advance(1000); s += w.beeps.slice(a).map((b) => (b.kind === 'short' ? 's' : 'L')).join('') || '.'; } return s; };
const PULL = ['=A T10:00', 'PULL 5-1 /4'];

test('one press runs the whole workout, done at 10:00 after a 5 second lead-in', () => {
  const w = load(PULL);
  w.tap('A'); assert.equal(w.main(), ' 005 5');
  w.advance(5000); assert.equal(w.main(), ' 020 5');
  w.advance(20000); assert.equal(w.main(), ' 215 4');
  w.advance(135000); assert.equal(w.main(), ' 016 4');
  w.advance(444000); assert.equal(w.main(), ' 001 1');
  w.advance(1000); assert.equal(w.main(), ' donE ');
  assert.deepEqual(Array.from(w.ctx.done[0].x[0].l, (s) => s[0]), [5, 4, 3, 2, 1]);
  assert.equal(w.ctx.done[0].e - w.ctx.done[0].i, 600);
});
test('3-2-1 and a long beep mean go, one long beep means stop, three mean done', () => {
  const w = load(['=A', 'PULL 2x2 10s /4']); w.tap('A');
  assert.equal(listen(w, 5), '.sssL'); assert.equal(listen(w, 8), '.......L');
  assert.equal(listen(w, 10), '......sssL'); assert.equal(listen(w, 10), '.......LLL.');
});
test('pause and carry on: in the lead-in, a set and a rest', () => {
  const w = load(PULL); w.tap('A');
  for (const [s, at] of [[2, ' 003 5'], [10, ' 013 5'], [30, ' 158 4']]) {
    w.advance(s * 1000); assert.equal(w.main(), at);
    w.tap('L'); assert.equal(w.main(), ' PAUSE'); const n = w.beeps.length; w.advance(300000); assert.equal(w.beeps.length, n);
    w.tap('L'); assert.equal(w.main(), at);
  }
});
test('ALARM ends a set early with every rep, and the time goes to rest; in a rest it starts the next set', () => {
  const w = load(PULL); w.tap('A'); w.advance(15000); w.tap('A');
  assert.equal(w.main(), ' 217 4'); assert.equal(w.ctx.ex[0].l[0][0], 5);
  w.advance(3000); w.tap('A'); assert.equal(w.main(), ' 016 4');
});
test('a missed rep is fixed while it runs, and it keeps running', () => {
  const w = load(PULL); w.tap('A'); w.advance(27000); w.hold('A', 1100); w.tap('L'); w.tap('A');
  assert.equal(w.ctx.ex[0].l[0][0], 4); w.advance(140000); assert.equal(w.ctx.mode, 3);
});
test('the next exercise starts by itself, planks and supersets too', () => {
  const w = load(['=A', 'PUSH 1x10 20s', 'PLANK 1x30s 20s', 'DIPS 2x5 20s', '&ROW 2x5 20s']); w.tap('A');
  w.advance((5 + 30 + 20 + 30 + 20 + 30 + 20 + 30 + 1) * 1000);
  assert.equal(w.main(), ' donE ');
  assert.deepEqual(Array.from(w.ctx.done[0].x, (e) => Array.from(e.l, (s) => s[0])), [[10], [30], [5, 5], [5, 5]]);
});
test('a weight takes turns with the rest clock', () => {
  const w = load(['=A', 'BENCH 2x5 225 1:00']); w.tap('A'); w.advance(20000);
  const seen = new Set(); for (let i = 0; i < 8; i++) { w.advance(1000); seen.add(/^225  5$/.test(w.main()) ? 'weight' : 'clock'); }
  assert.equal(seen.size, 2);
});
test('no A in the settings, no change', () => {
  const w = load(['=T10:00', 'PULL 5-1 /4']); w.tap('A'); assert.equal(w.main(), '     5'); w.advance(60000); assert.equal(w.main(), '     5');
});
