// SPDX-License-Identifier: MIT
// Packs a workout into the watch's 10 databank entries for the wger-unofficial face, whose readPlan() undoes it.
// wger-ollee ships a copy of this file; its tests fail when the two differ.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WgerCode = factory();
})(this, function () {
  'use strict';
  const ENTRIES = 10, TEXT = 20, SETS_MAX = 39;
  const two = (v) => String.fromCharCode(33 + Math.floor(v / 94), 33 + (v % 94));

  // The fingerprint the face reports with a finished workout; the checksum is taken from it too.
  function hashOf(lines) {
    let h = 0;
    for (const c of lines.join('').slice(3)) h = (h * 31 + c.charCodeAt(0)) % 65521;
    return h;
  }

  // Sets as runs the format can say at once: the same weight and rest, with reps level or moving by one.
  function runsOf(e) {
    const runs = [];
    e.r.forEach((r, i) => {
      const g = e.g[i] < 0 ? 90 : e.g[i], w = Math.round(e.w[i] * 100) / 100, l = runs[runs.length - 1];
      const step = l ? r - l.last : 9;
      if (l && l.w === w && l.g === g && (l.n === 1 ? Math.abs(step) < 2 : step === l.step)) { l.n++; l.step = step; l.last = r; }
      else runs.push({ r, w, g, n: 1, step: 0, last: r });
    });
    return runs;
  }

  // plan: { auto, quiet, kg, total (seconds), ex: [{ n name, s superset, t timed, m max reps, c clock, p pace, r, w, g per set }] }.
  // Gives { lines, hash }, or null when it doesn't fit. Out-of-range numbers throw rather than wrap.
  function encode(plan) {
    let acc = 0, have = 0, body = '', w = 0, g = 90, p = 3;
    const put = (v, n) => {
      if (!(Number.isInteger(v) && v >= 0 && v < 2 ** n)) throw new RangeError(`${v} can't go on the watch.`);
      for (let i = n - 1; i >= 0; i--) {
        acc = acc * 2 + (Math.floor(v / 2 ** i) % 2);
        if (++have === 13) { body += two(acc); acc = have = 0; }
      }
    };
    const flag = (v) => { put(v ? 1 : 0, 1); return !!v; };
    flag(plan.auto); flag(plan.quiet); flag(plan.kg);
    if (flag(plan.total)) put(plan.total, 13);
    plan.ex.forEach((e, i) => {
      if (i) put(1, 1);
      const name = e.n.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'EX';
      for (const c of name) put(c.charCodeAt(0) - 64, 5);
      if (name.length < 6) put(0, 5);
      if (flag(e.s || e.t || e.m || e.c)) { flag(e.s); flag(e.t); flag(e.m); flag(e.c); }
      if (flag(e.p !== p)) put(p = e.p, 6);
      if (!e.r.length || e.r.length > SETS_MAX) throw new RangeError(`${e.r.length} sets can't go on the watch.`);
      runsOf(e).forEach((u, k) => {
        if (k) put(1, 1);
        if (flag(u.n > 4)) put(u.n - 1, 6); else put(u.n - 1, 2);
        if (u.n > 1 && flag(u.step)) flag(u.step > 0);
        if (flag(u.r > 31)) put(u.r, 12); else put(u.r, 5);
        if (flag(u.w !== w)) {
          w = u.w;
          if (flag(w % 2.5 || w > 637.5)) put(Math.round(w * 100), 17); else put(w / 2.5, 8);
        }
        if (flag(u.g !== g)) {
          g = u.g;
          if (flag(g % 15 || g > 465)) put(g, 12); else put(g / 15, 5);
        }
      });
      put(0, 1);
    });
    put(0, 1);
    while (have) put(0, 1);
    const n = Math.ceil((body.length + 3) / TEXT);
    if (n > ENTRIES) return null;
    const hash = hashOf([`   ${body}`]), all = String.fromCharCode(33 + n) + two(hash % 8836) + body, lines = [];
    for (let i = 0; i < n; i++) lines.push(all.slice(i * TEXT, i * TEXT + TEXT));
    return { lines, hash };
  }

  // How many of the entries, from index i, are one packed workout; 0 when they aren't.
  function lengthAt(texts, i) {
    const n = (texts[i] || '').charCodeAt(0) - 33;
    if (!(n > 0 && n <= ENTRIES) || i + n > texts.length) return 0;
    const mine = texts.slice(i, i + n);
    return mine.join('').length > 4 && mine[0].slice(1, 3) === two(hashOf(mine) % 8836) ? n : 0;
  }

  return { encode, lengthAt, hashOf };
});
