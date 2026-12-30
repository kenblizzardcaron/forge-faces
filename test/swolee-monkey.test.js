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
  for (let seed = 1; seed <= 60; seed++) {
    const w = load(VALID.slice(0, 2 + (seed % 4)));
    session(w, seed, 100, () => check(w));
  }
});
