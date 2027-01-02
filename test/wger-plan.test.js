const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./wger-helpers');

test('lines the phone split join up; different ones stay apart', () => {
  const sets = (l) => [...load(l).ctx.ex].map((e) => [e.n, [...e.r].join()]);
  assert.deepEqual(sets(['DIPS 9,8 @2:15', 'DIPS 7,6 @2:15']), [['DIPS', '9,8,7,6']]);
  assert.deepEqual(sets(['SQUAT 1x5 225', 'SQUAT 1x5 245']), [['SQUAT', '5,5']]);
  assert.deepEqual(sets(['ROW 3x8 50', '&DIPS 3x8', 'DIPS 3x8']).length, 3);
});
test('settings come along with the workout', () => {
  const cfg = (l) => ({ ...load([l, 'DIPS 2x5']).ctx.cfg }), off = { rest: 90, auto: 0, quiet: 0, kg: 0, total: 0 };
  assert.deepEqual(cfg('=KG'), { ...off, kg: 1 }); assert.deepEqual(cfg('=Q A T10:00'), { ...off, quiet: 1, auto: 1, total: 600 }); assert.deepEqual(cfg('=???'), off);
});
test("other people's databank lines are ignored", () => {
  const w = load([], ['2020-03-01 sober', '08:00 -4 22:00 water', 'Locker 42-17-5', 'WiFi: hunter2', '% 260101 261231 year', 'AGE 1990-05-01 dwm', '12-25 09:00 xmas', '', 'MO 07:30 gym', '????']);
  assert.equal(w.ctx.plan.length, 0); assert.equal(w.ctx.mode, w.ctx.FREE);
});
