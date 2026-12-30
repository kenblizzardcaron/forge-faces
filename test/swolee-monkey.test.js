const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load, session, VALID } = require('./swolee-helpers');

// The invariants after every action; a broken one throws with its seed and step from session().
function check(w) {
  const c = w.ctx;
  assert.equal(w.main().length, 6);
  assert.equal(w.day().length, 2);
  assert.ok(c.ex.length > 0, 'ex is empty');
  for (const e of c.ex) {
    assert.ok(e.l.length <= e.r.length, `${e.n} logged ${e.l.length} of ${e.r.length} planned`);
    for (const s of e.l) assert.ok(Number.isInteger(s[0]) && s[0] >= 0, `${e.n} logged count ${s[0]}`);
  }
  assert.ok(Number.isInteger(c.endAt), `endAt ${c.endAt}`);
}

test('60 seeded random sessions keep the invariants', () => {
  let quiet = 0, review = 0;
  for (let seed = 1; seed <= 60; seed++) {
    // Even seeds start quiet, since random picks rarely leave the quiet setting on.
    const first = seed % 2 ? [] : ['=LB 45 90 Q'];
    const w = load(first.concat(VALID.slice(0, 2 + (seed % 4))));
    // The light is lit for 200 ms, shorter than most advances, so count each led_on call instead of w.led.
    const led = w.ctx.Ollee.led_on;
    w.ctx.Ollee.led_on = () => { quiet++; led(); };
    session(w, seed, 100, () => {
      check(w);
      if (w.main().startsWith(' nE')) review++;
    });
  }
  assert.ok(review > 0, 'the next-weight review page never came on');
  assert.ok(quiet > 0, 'the quiet light never came on');
});
