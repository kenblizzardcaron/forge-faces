const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Code = require('../tools/wger-code');
const { loadFace } = require('../tools/harness');

const face = (lines) => loadFace('wger-unofficial.js', { databank: [...lines, ...Array(10 - lines.length).fill('')] }).ctx;
const plain = (x) => JSON.parse(JSON.stringify(x));
function random(seed) {
  let a = seed;
  return (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return Math.floor((a / 0x80000000) * n); };
}
function workout(int, most) {
  const pick = (x) => x[int(x.length)];
  return { auto: int(2), quiet: int(2), kg: int(2), total: pick([0, 0, 600, 1, 7200]), ex: Array.from({ length: 1 + int(most) }, () => {
    const e = { n: Array.from({ length: 2 + int(5) }, () => String.fromCharCode(65 + int(26))).join(''), s: int(2), t: int(2), m: int(2), c: int(2), p: pick([3, 3, 1, 60]), r: [], w: [], g: [] };
    for (let i = 1 + int(pick([5, 39])), r = 1 + int(30), w = 0, g = 90; i--;) {
      r = pick([r, r, r + 1, Math.max(1, r - 1), 1 + int(300), 3599]); w = pick([w, w, 0, 2.5 * int(260), int(99900) / 100]); g = pick([g, g, 0, 15 * int(40), int(3600)]);
      e.r.push(r); e.w.push(w); e.g.push(g);
    }
    return e;
  }) };
}

test('the face reads back exactly what was packed: 1500 random workouts', () => {
  let fitted = 0, over = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    const p = workout(random(seed), seed % 3 ? 3 : 8), out = Code.encode(p);
    if (!out) { over++; continue; }
    fitted++;
    assert.ok(out.lines.length <= 10 && out.lines.every((l, i) => /^[!-~]{1,20}$/.test(l) && (l.length === 20 || i === out.lines.length - 1)), `seed ${seed}`);
    const c = face(out.lines);
    assert.deepEqual(plain(c.plan), plain(p.ex.map(({ n, s, r, m, t, w, g, c: clock, p: pace }) => ({ n, s, r, m, t, w, g, c: clock, p: pace }))), `seed ${seed}`);
    assert.deepEqual([c.cfg.auto, c.cfg.quiet, c.cfg.kg, c.cfg.total, c.hash], [p.auto, p.quiet, p.kg, p.total, out.hash], `seed ${seed}`);
  }
  assert.ok(fitted > 700 && over > 50, `${fitted} fitted, ${over} too long`);
});
test('a damaged entry is refused, not half read', () => {
  const int = random(5); let same = 0;
  for (let k = 0; k < 3000; k++) {
    const { lines } = Code.encode({ total: 600, ex: workout(int, 1).ex.map((e) => ({ ...e, r: e.r.slice(0, 5), w: e.w.slice(0, 5), g: e.g.slice(0, 5) })) });
    const i = int(lines.length), j = int(lines[i].length), c = String.fromCharCode(33 + int(94));
    if (lines[i][j] === c) continue;
    const was = plain(face(lines).plan);
    lines[i] = lines[i].slice(0, j) + c + lines[i].slice(j + 1);
    const now = plain(face(lines).plan);
    if (now.length && JSON.stringify(now) !== JSON.stringify(was)) same++;
  }
  assert.ok(same < 3, `${same} slipped through`);
});
test('notes are never a workout, and a workout knows its own entries', () => {
  for (const t of ['', '!', '"', '"!!', '#1 dad', '$$$$', '+1 555 0100', '(see desk)', '% 260101 year', '~', ' ', "'quoted'", 'DIPS 3x3']) {
    assert.equal(face([t, 'another note']).plan.length, 0, t); assert.equal(Code.lengthAt([t, 'another note'], 0), 0, t);
  }
  const reps = [9, 2, 7, 1, 8, 3, 6, 40, 5], { lines } = Code.encode({ ex: ['ROW', 'DIPS'].map((n) => ({ n, p: 3, r: reps, w: reps.map((x) => x * 7), g: reps.map((x) => x * 11) })) }), all = [...lines, 'MY NOTE'];
  assert.equal(Code.lengthAt(all, 0), lines.length); assert.equal(Code.lengthAt(all, lines.length), 0); assert.equal(Code.lengthAt(lines.slice(0, -1), 0), 0);
  assert.deepEqual(plain(face(all).plan), plain(face(lines).plan));
});
test('numbers past the limits throw instead of wrapping', () => {
  const e = (more) => ({ ex: [{ n: 'ROW', p: 3, r: [5], w: [0], g: [90], ...more }] });
  for (const bad of [{ r: [4096] }, { w: [1400] }, { w: [-5] }, { g: [5000] }, { p: 64 }, { r: [], w: [], g: [] }, { r: Array(40).fill(5), w: Array(40).fill(0), g: Array(40).fill(90) }, { r: [NaN] }]) assert.throws(() => Code.encode(e(bad)), RangeError, JSON.stringify(bad));
  assert.ok(Code.encode(e({})));
});
test('what fits: twenty plain exercises, nine with a full warm-up', () => {
  const most = (r, w, g) => { let n = 0; while (Code.encode({ ex: Array(n + 1).fill({ n: 'SQUATS', p: 3, r, w, g }) })) n++; return n; };
  assert.ok(most([10, 10, 10], [135, 135, 135], [90, 90, 90]) >= 20);
  assert.ok(most([10, 8, 5, 5, 5, 5], [45, 95, 135, 185, 185, 185], [60, 60, 90, 180, 180, 180]) >= 9);
  assert.ok(most([12, 10, 8, 6], [135, 155, 175, 195], [120, 120, 150, 180]) >= 8);
});
