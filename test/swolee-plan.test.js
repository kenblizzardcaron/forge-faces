const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

test('reads days in order', () => {
  const w = load(['A SQUAT 5x5 225', 'B ROW 3x8', 'A BENCH 5x5 185']);
  assert.deepEqual([...w.ctx.days], ['A', 'B']);
  assert.deepEqual([...w.ctx.ex].map((e) => e.n), ['SQUAT', 'BENCH']);
});
test('settings line', () => {
  const cfg = (l) => ({ ...load([l]).ctx.cfg });
  assert.deepEqual(cfg('=KG'), { kg: 1, bar: 20, rest: 90, quiet: 0 });
  assert.deepEqual(cfg('=lb 35 2:00 q'), { kg: 0, bar: 35, rest: 120, quiet: 1 });
  assert.deepEqual(cfg('=???'), { kg: 0, bar: 45, rest: 90, quiet: 0 });
});
test("other people's databank lines are ignored", () => {
  const w = load(['2020-03-01 sober', '08:00 -4 22:00 water', 'Locker 42-17-5', 'WiFi: hunter2', '% 260101 261231 year', 'AGE 1990-05-01 dwm', '12-25 09:00 xmas', '', 'MO 07:30 gym', '????']);
  assert.equal(w.ctx.plan.length, 0); assert.equal(w.ctx.mode, w.ctx.FREE);
});
