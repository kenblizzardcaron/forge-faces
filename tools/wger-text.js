// Workouts written by hand for tests and pictures: 'BENCH 1x10 45 1:00 3x5 185 3:00', '&ROW 3x8', '=A T10:00'.
// The watch never sees this; wger-code.js turns it into what the databank holds.
const WgerCode = require('./wger-code');
// Whole number from digits only; '', signs, spaces and dots give -1.
function whole(t) {
  if (!t) return -1;
  var n = 0, i, c;
  for (i = 0; i < t.length; i++) {
    c = t.charCodeAt(i) - 48;
    if (c < 0 || c > 9) return -1;
    n = n * 10 + c;
  }
  return n;
}
// Seconds from m:ss (two-digit ss under 60) or from 10S, up to max or 3599; -1 for anything else.
function dur(t, max) {
  var i = t.indexOf(':'), m, s, v;
  if (i < 0) v = t.slice(-1) == 'S' ? whole(t.slice(0, -1)) : -1;
  else {
    m = whole(t.slice(0, i));
    s = t.length - i == 3 ? whole(t.slice(i + 1)) : -1;
    v = m < 0 || s < 0 || s > 59 ? -1 : m * 60 + s;
  }
  return v > (max || 3599) ? -1 : v;
}
// Weight or step number: digit first, then only digits, '.', ',' (a decimal point) and LBKGS; else -1.
function num(t) {
  var k, ok = whole(t.charAt(0)) >= 0;
  for (k = 0; ok && k < t.length; k++) ok = '0123456789.,LBKGS'.indexOf(t.charAt(k)) >= 0;
  return ok ? parseFloat(t.split(',').join('.')) : -1;
}
// A plan token starts with a digit and holds an X, a comma or a dash.
function isPlan(t) {
  return t && whole(t.charAt(0)) >= 0 && (t.indexOf('X') >= 0 || t.indexOf(',') >= 0 || t.indexOf('-') >= 0);
}
// Fills o's sets from a plan token: m if the last set is max reps, t if timed. False past a limit.
function parsePlan(o, p) {
  var x, n, v, a, b, k, lim = 300;
  if (p.indexOf(',') >= 0) {
    o.r = p.split(',').map(whole);
    if (o.r.length < 2 || o.r.length > 39) return false;
  } else if (p.indexOf('X') >= 0) {
    x = p.split('X');
    n = whole(x[0]);
    if (x.length != 2 || n < 1 || n > 39) return false;
    v = x[1];
    if (v.slice(-1) == 'S') { o.t = 1; lim = 3599; v = v.slice(0, -1); }
    else if (v.slice(-1) == '+') { o.m = 1; v = v.slice(0, -1); }
    v = whole(v);
    o.r = [];
    for (k = 0; k < n; k++) o.r.push(v);
  } else {
    x = p.split('-');
    a = whole(x[0]);
    b = whole(x[1]);
    if (x.length != 2 || a < 0 || b < 0 || Math.abs(a - b) > 9) return false;
    o.r = [];
    for (k = 0; k <= Math.abs(a - b); k++) o.r.push(a < b ? a + k : a - k);
  }
  for (k = 0; k < o.r.length; k++) if (o.r[k] < 1 || o.r[k] > lim) return false;
  return true;
}
// Upper-case words of a line, blanks dropped; shared by parseLine and setup.
function tokens(text) {
  var raw = String(text).toUpperCase().split(' '), tk = [], k;
  for (k = 0; k < raw.length; k++) if (raw[k]) tk.push(raw[k]);
  return tk;
}
// Shallow copy, so an ex entry or cfg never shares an object with plan or settings.
function copy(o) {
  var c = {}, k;
  for (k in o) c[k] = o[k];
  return c;
}
// One exercise's text as a plain object, or null when it breaks a rule. Limits are checked here so no text can throw later.
// r, w and g hold each set's reps, weight and rest. More sets can follow as 3X5; they keep the weight and rest until told otherwise.
function parseLine(text) {
  var o = { n: '', s: 0, r: [], m: 0, t: 0, w: [], g: [], c: 0, p: 3 }, tk = tokens(text), i = 0, k, c, q, v, nm, a = 0, w = 0, g = -1, x;
  if (tk[0] && tk[0].length == 1 && tk[0] >= 'A' && tk[0] <= 'G' && !isPlan(tk[1])) i++;
  if (tk[i] == '&') { o.s = 1; i++; }
  nm = tk[i] || '';
  if (nm.charAt(0) == '&') { o.s = 1; nm = nm.slice(1); }
  o.n = nm;
  c = nm.charAt(0);
  if (c < 'A' || c > 'Z') return null;
  k = i + 1;
  while (k < tk.length && !isPlan(tk[k])) k++;
  if (k == tk.length) return null;
  for (; k < tk.length; k++) {
    q = tk[k];
    if (!o.r.length || (isPlan(q) && q.indexOf('X') > 0)) {
      x = { m: 0, t: 0 };
      a = o.r.length;
      if (!parsePlan(x, q) || o.m || (a && x.t != o.t) || a + x.r.length > 39) return null;
      o.r = o.r.concat(x.r); o.m = x.m; o.t = x.t;
    }
    else if (q.charAt(0) == '@') { v = dur(q.slice(1)); if (v >= 0) { g = v; o.c = 1; } }
    else if (q.charAt(0) == '/') { v = whole(q.slice(1)); if (v > 0 && v < 61) o.p = v; }
    else if ((v = dur(q)) >= 0) g = v;
    else if ((v = num(q)) >= 0 && v <= 999.5) w = v;
    for (i = a; i < o.r.length; i++) { o.w[i] = w; o.g[i] = g; }
  }
  return o;
}
// Settings with one '=' line applied to a fresh copy: Q for the light, A for hands-free, T10:00 to finish in, and the default rest (the second bare number).
function setup(text) {
  var c = {}, tk = tokens(text.slice(1)), k, t, v, n = 0;
  for (k = 0; k < tk.length; k++) {
    t = tk[k];
    if (t == 'Q') c.quiet = 1;
    else if (t == 'A') c.auto = 1;
    else if (t.charAt(0) == 'T') c.total = dur(t.slice(1), 7200);
    else if (t == 'KG') c.kg = 1;
    else if ((v = dur(t)) >= 0) c.rest = v;
    else if ((v = num(t)) >= 0 && n++ == 1 && whole(t) >= 0 && v <= 3599) c.rest = v;
  }
  return c;
}
// True when line l is more sets of exercise p, at whatever weight and rest.
function continues(p, l) {
  return p && p.n == l.n && !(p.s || l.s || p.m) && p.t == l.t && p.c == l.c && p.p == l.p && p.r.length + l.r.length < 40;
}
// The lines as one workout; what isn't an exercise or settings is skipped.
function read(lines) {
  const plan = { ex: [] };
  for (const t of lines) {
    if (t.charAt(0) === '=') { Object.assign(plan, setup(t)); continue; }
    const l = parseLine(t), p = plan.ex[plan.ex.length - 1];
    if (!l) continue;
    if (continues(p, l)) { p.r = p.r.concat(l.r); p.w = p.w.concat(l.w); p.g = p.g.concat(l.g); p.m = l.m; } else plan.ex.push(l);
  }
  return plan;
}
// The databank entries for the lines; none when there's no exercise in them.
function bank(lines) {
  const plan = read(lines);
  return plan.ex.length ? WgerCode.encode(plan).lines : [];
}
module.exports = { parseLine, setup, read, bank };
