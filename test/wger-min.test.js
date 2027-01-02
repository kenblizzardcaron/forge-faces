const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadFace, loadSource } = require('../tools/harness');
const { session, entries, VALID } = require('./wger-helpers');

const ROOT = path.join(__dirname, '..');
const MAX_MIN_BYTES = 6500;

// The screen, light and beeps after every action of one seeded session.
function trace(code, seed, lines) {
  const out = [];
  const w = loadSource(code, { databank: entries(lines) });
  const snap = () => JSON.stringify([w.main(), w.day(), w.colon, w.lap, w.pm, w.led, w.beeps.map((b) => b.kind + b.t)]);
  out.push(snap());
  session(w, seed, 100, () => out.push(snap()));
  return out;
}

test('wger-unofficial.min.js keeps its hooks: two taps, a 9 s set', () => {
  const w = loadFace('wger-unofficial.min.js', { databank: entries(['SQUAT 2x5 225 9s']) });
  w.tap('A'); w.tap('A'); w.advance(9000);
  assert.equal(w.main(), '225  5');
  assert.equal(w.day(), ' 2');
  assert.equal(w.beeps.length, 4);
});

test('wger-unofficial.min.js is at most 6500 bytes', () => {
  assert.ok(fs.statSync(path.join(ROOT, 'wger-unofficial.min.js')).size <= MAX_MIN_BYTES);
});

test('wger-unofficial.min.js matches wger-unofficial.js on 20 random sessions', () => {
  const src = fs.readFileSync(path.join(ROOT, 'wger-unofficial.js'), 'utf8');
  const min = fs.readFileSync(path.join(ROOT, 'wger-unofficial.min.js'), 'utf8');
  for (let seed = 1; seed <= 20; seed++) {
    const lines = (seed % 2 ? [] : ['=LB 45 90 Q']).concat(VALID.slice(0, 2 + (seed % 4)));
    assert.deepEqual(trace(min, seed, lines), trace(src, seed, lines), `seed ${seed}`);
  }
});
