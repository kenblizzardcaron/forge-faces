const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');
const WARM = 'BENCH 1x10 45 1:00 1x8 95 1x5 135 1:30 3x5 185 3:00';

test('a warm-up ramp is one exercise, each set with its own weight and rest', () => {
  const w = load(['BENCH 1x10 45 1:00 1', '>x8 95 1x5 135 1:30', '>3x5 185 3:00'].map((l, i) => (i === 2 ? '> ' + l.slice(1) : l)));
  assert.equal(w.ctx.ex.length, 1); const e = w.ctx.ex[0];
  assert.deepEqual([[...e.r], [...e.w], [...e.g]], [[10, 8, 5, 5, 5, 5], [45, 95, 135, 185, 185, 185], [60, 60, 90, 180, 180, 180]]);
  w.tap('A'); const seen = [];
  for (const [kg, rest] of [[' 45 10', 60], [' 95  8', 60], ['135  5', 90], ['185  5', 180], ['185  5', 180], ['185  5', 0]]) {
    assert.equal(w.main(), kg); w.advance(3000); w.tap('A'); seen.push(w.ctx.endAt - w.ctx.sec()); if (rest) { assert.equal(seen.pop(), rest); w.advance(rest * 1000); }
  }
  assert.equal(w.main(), ' donE ');
});
test('a whole session packs into the ten entries and keeps its hash', () => {
  const day = [WARM, 'INCLIN 1x10 45 1:00 2x10 60 2:00', 'SEATED 1x10 70 1:00 2x10 120 2:00', 'LAT 1x12 80 1:00 2x12 110 1:30', 'LATERA 3x15 20 1:00'], all = day.join(';'), lines = [];
  for (let t = all; t;) { let n = lines.length ? 19 : 20; while (t.charAt(n - 1) === ' ') n--; lines.push((lines.length ? '>' : '') + t.slice(0, n)); t = t.slice(n); }
  assert.ok(lines.length <= 10, String(lines.length)); const w = load(lines);
  assert.deepEqual([...w.ctx.ex].map((e) => [e.n, e.r.length]), [['BENCH', 6], ['INCLIN', 3], ['SEATED', 3], ['LAT', 3], ['LATERA', 3]]);
  assert.equal(w.ctx.hash, [...day.join('')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 65521, 0));
});
test('changed weights come back when the phone asks; unchanged ones are not flagged', () => {
  const ask = (w, q) => { w.connect(true); w.rx(q); return String(w.sent[w.sent.length - 1]).replace(/~\d+\n$/, ''); };
  const w = load(['BENCH 2x5 185', 'ROW 1x8 97.5']); w.tap('A'); w.tap('A'); w.hold('A', 1100); w.advance(3000); w.tap('A'); w.tap('L'); w.advance(3000); w.tap('A');
  for (let k = 0; k < 9 && w.main() !== ' donE '; k++) { w.advance(3000); w.tap('A'); }
  assert.equal(w.main(), ' donE '); assert.equal(ask(w, 'E00'), '2:5,5w'); assert.equal(ask(w, 'W00'), '180,180'); assert.equal(ask(w, 'E01'), '1:8'); assert.equal(ask(w, 'W01'), '97.5'); assert.equal(ask(w, 'W02'), 'no');
});
test('a finish time can be up to two hours', () => {
  const t = (l) => load([l, 'DIPS 2x5']).ctx.cfg.total;
  assert.equal(t('=T90:00'), 5400); assert.equal(t('=T120:00'), 7200); assert.ok(!(t('=T121:00') > 0));
});
test("a stray carry-on entry doesn't crash or invent an exercise", () => {
  for (const l of [['>'], ['> 3x5 100'], ['', '>BENCH'], [';;'], ['BENCH;ROW']]) assert.equal(load(l).ctx.plan.length, 0, l.join('|'));
});
test('a hundred in one set fits, by hand and hands-free', () => {
  const w = load(['PUSHUP 1x100']); w.tap('A'); assert.equal(w.main(), '   100'); w.tap('A'); assert.equal(w.ctx.ex[0].l[0][0], 100);
  const h = load(['=A', 'PUSHUP 1x100']); h.tap('A'); h.advance(8000); assert.match(h.main(), /^ 45\d  $/); h.advance(310000); assert.equal(h.main(), ' donE '); assert.equal(h.ctx.done[0].x[0].l[0][0], 100);
});
