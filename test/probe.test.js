const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadFace } = require('../tools/harness');

const FACE = 'tools/probe/probe.js';
const LINE = 'A SQUAT 5x5 225 3:00';

test('page 1 reads the databank line', () => {
  assert.equal(loadFace(FACE, { databank: [LINE] }).main(), ' OK 20');
});

test('page 1 reports a wrong line and its length', () => {
  assert.equal(loadFace(FACE, { databank: ['nope'] }).main(), 'no   4');
});

test('page 2 counts workouts, A adds one', () => {
  const w = loadFace(FACE);
  w.tap('L');
  w.tap('A'); w.tap('A'); w.tap('A');
  assert.equal(w.main(), '     3');
  assert.equal(w.day(), ' 2');
});

test('page 3 shows a millisecond difference', () => {
  const w = loadFace(FACE);
  w.tap('L'); w.tap('L');
  assert.equal(w.day(), ' 3');
  assert.match(w.main(), /^ *\d+$/);
});

test('page 4 echoes, counts and shows LAP while connected', () => {
  const w = loadFace(FACE);
  w.tap('L'); w.tap('L'); w.tap('L');
  w.connect(true);
  w.rx('ping 1');
  assert.deepEqual(w.sent, ['echo:ping 1']);
  assert.equal(w.lap, true);
  assert.equal(w.main(), '     1');
});

test('colon differs one second apart', () => {
  const w = loadFace(FACE);
  const before = w.colon;
  w.advance(1000);
  assert.notEqual(w.colon, before);
});
