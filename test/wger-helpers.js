const { loadFace } = require('../tools/harness');

// A fresh wger face whose databank holds the given lines.
function load(lines) {
  return loadFace('wger-unofficial.js', { databank: lines });
}

// Shared lines that parse (want is set); the rest are junk for the databank.
const VALID = require('./wger-lines.json').filter((c) => c.want).map((c) => c.line);
// Extra picks so random sessions reach the quiet light and short rests.
const PICKS = VALID.concat(['=KG 20 60', '=LB 45 90 Q', 'ROW 1x5 135 9s +5', 'PRESS 1x5 22.5 0s +2.5', '=T10:00', '=KG T0:30', '=A T10:00', '=A', '=Q A T5:00', 'PUSH 5x20 /3', '&PULL 5-1 /4', 'BENCH 1x10 45 1:00 1x', '>8 95 3x5 185 3:00', 'ROW 3x8 100;CURL 2x12']);

// Small seeded generator (mulberry32), so a seed replays the same session.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 =+-:,.@&';
const ON = [[0.45, 'tap'], [0.05, 'rx'], [0.1, 'hold'], [0.2, 'advance'], [0.05, 'leave'], [0.05, 'minute'], [0.05, 'change'], [0.02, 'empty'], [0.03, 'refill']];
const OFF = [[0.3, 'advance'], [0.15, 'minute'], [0.25, 'change'], [0.05, 'empty'], [0.05, 'refill'], [0.2, 'return']];

function pickAction(table, x) {
  let acc = 0;
  for (const [p, name] of table) {
    acc += p;
    if (x < acc) return name;
  }
  return table[table.length - 1][1];
}

// Runs one seeded session of random actions on a loaded face, calling check() after each.
// Off screen only time, minute ticks, databank edits and the return are used. A failure names the seed and step.
function session(w, seed, steps, check) {
  const r = rng(seed), pick = (xs) => xs[Math.floor(r() * xs.length)], int = (n) => Math.floor(r() * n);
  let active = true;
  for (let step = 1; step <= steps; step++) {
    const name = pickAction(active ? ON : OFF, r());
    try {
      if (name === 'tap') w.tap(r() < 0.5 ? 'A' : 'L');
      else if (name === 'hold') { const b = r() < 0.5 ? 'A' : 'L'; w.hold(b, b === 'A' ? 1100 : 1600); }
      else if (name === 'advance') w.advance(int(40001));
      else if (name === 'rx') { w.connect(true); w.rx('G0'); const id = String(w.sent[w.sent.length - 1]).split(',')[0]; w.rx(pick(['?', 'G0', 'G2', 'E00', 'E11', 'W00', 'P', 'K1', 'K' + id, 'Z', ''])); }
      else if (name === 'leave') { w.setActive(false); active = false; }
      else if (name === 'return') { w.setActive(true); active = true; }
      else if (name === 'minute') w.minute();
      else if (name === 'change') w.databank[int(10)] = r() < 0.5 ? pick(PICKS) : randomText(r, int(21));
      else if (name === 'empty') w.databank.fill('');
      else {
        w.databank.fill('');
        for (let i = 0, n = 2 + int(4); i < n; i++) w.databank[i] = pick(PICKS);
      }
      check();
    } catch (e) {
      throw new Error(`seed ${seed} step ${step} (${name}): ${e.message}`);
    }
  }
}

function randomText(r, n) {
  let s = '';
  for (let i = 0; i < n; i++) s += CHARS[Math.floor(r() * CHARS.length)];
  return s;
}

module.exports = { load, session, VALID, PICKS };
