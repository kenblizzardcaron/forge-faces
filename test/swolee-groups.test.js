const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./swolee-helpers');

const tapA = (w) => { w.advance(2000); w.tap('A'); };
test('superset alternates, resting after the last', () => {
  const w = load(['CURL 2x10 30 1:00', '&DIPS 2x8 0:45', 'ROW 1x8']);
  w.tap('A'); assert.equal(w.main(), ' 30 10');
  tapA(w); assert.equal(w.main(), '     8'); assert.equal(w.day(), ' 1');
  tapA(w); assert.equal(w.main(), ' 045  '); assert.equal(w.day(), ' 2');
  w.advance(45000); assert.equal(w.main(), ' 30 10'); assert.equal(w.day(), ' 2');
  tapA(w); tapA(w); w.advance(45000); assert.equal(w.main(), '   rOW');
});
test('uneven superset finishes the longer one', () => {
  const w = load(['CURL 2x10 30 9s', '&DIPS 1x8 9s']);
  w.tap('A'); tapA(w); tapA(w); w.advance(9000); assert.equal(w.main(), ' 30 10'); tapA(w); assert.equal(w.main(), ' donE ');
});
test('a watch clock set back does not lock A', () => {
  const w = load(['SQUAT 2x5 225']); w.tap('A'); w.tap('A'); w.ctx.loggedAt += 3600000; w.tap('A'); assert.equal(w.main(), '225  5');
});
test('sets on the clock keep their starts, early or late', () => {
  const w = load(['DIPS 8,7,6,5 @2:15']); w.tap('A');
  w.advance(30000); w.tap('A'); assert.equal(w.main(), ' 145  ');
  w.advance(105000); assert.equal(w.main(), '     7');
  w.advance(200000); w.tap('A'); assert.equal(w.main(), '     6');
  w.advance(10000); w.tap('A'); assert.equal(w.main(), ' 100  ');
});
test('coming back to a clocked exercise starts its clock afresh', () => {
  const w = load(['DIPS 8,7,6 @1:00', 'ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(60000);
  w.ctx.mode = w.ctx.PICK; w.tap('A'); w.advance(2000); w.tap('A'); assert.equal(w.main(), ' 058  ');
});
