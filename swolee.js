// swolee: a weightlifting face. Each databank line is one exercise: name, plan, then optional rest, weight and step.
// Upload swolee.min.js, the built copy of this file.
const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND;
var settings = { kg: 0, bar: 45, rest: 90, quiet: 0 };
var PICK = 0, READY = 1, REST = 2, WORK = 3, REVIEW = 4, FREE = 5, mode = PICK;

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
// Seconds from m:ss (two-digit ss under 60) or from 10S; -1 for anything else.
function dur(t) {
  var i = t.indexOf(':'), m, s;
  if (i < 0) return t.slice(-1) == 'S' ? whole(t.slice(0, -1)) : -1;
  m = whole(t.slice(0, i));
  s = t.length - i == 3 ? whole(t.slice(i + 1)) : -1;
  return m < 0 || s < 0 || s > 59 ? -1 : m * 60 + s;
}
// Weight or step number: digit first, then only digits, '.', ',' (a decimal point) and LBKGS; else -1.
function num(t) {
  var k, ok = whole(t.charAt(0)) >= 0;
  for (k = 0; ok && k < t.length; k++) ok = '0123456789.,LBKGS'.indexOf(t.charAt(k)) >= 0;
  return ok ? parseFloat(t.split(',').join('.')) : -1;
}
// A plan token starts with a digit and holds an X, a comma or a dash.
function isPlan(t) {
  return !!t && whole(t.charAt(0)) >= 0 && (t.indexOf('X') >= 0 || t.indexOf(',') >= 0 || t.indexOf('-') >= 0);
}
// Sets for a plan token, or null past a limit. m: last set is max reps; t: timed.
function plan(p) {
  var x, n, v, a, b, k, r = [], m = 0, tm = 0, lim = 99;
  if (p.indexOf(',') >= 0) {
    r = p.split(',').map(whole);
    if (r.length < 2 || r.length > 39) return null;
  } else if (p.indexOf('X') >= 0) {
    x = p.split('X');
    n = whole(x[0]);
    if (x.length != 2 || n < 1 || n > 39) return null;
    v = x[1];
    if (v.slice(-1) == 'S') { tm = 1; lim = 3599; v = v.slice(0, -1); }
    else if (v.slice(-1) == '+') { m = 1; v = v.slice(0, -1); }
    v = whole(v);
    for (k = 0; k < n; k++) r.push(v);
  } else {
    x = p.split('-');
    a = whole(x[0]);
    b = whole(x[1]);
    if (x.length != 2 || a < 0 || b < 0 || Math.abs(a - b) > 9) return null;
    for (k = 0; k <= Math.abs(a - b); k++) r.push(a < b ? a + k : a - k);
  }
  for (k = 0; k < r.length; k++) if (r[k] < 1 || r[k] > lim) return null;
  return { r: r, m: m, t: tm };
}
// One databank line as a plain object, or null when it breaks a rule. Limits are checked here so no text can throw later.
function parseLine(text) {
  var raw = String(text).toUpperCase().split(' '), tk = [], i = 0, k, c, nm, s = 0, day = '', pl, q, v, g = -1, cl = 0, w = 0, st = 0;
  for (k = 0; k < raw.length; k++) if (raw[k]) tk.push(raw[k]);
  if (tk[0] && tk[0].length == 1 && tk[0] >= 'A' && tk[0] <= 'G' && !isPlan(tk[1])) day = tk[i++];
  if (tk[i] == '&') { s = 1; i++; }
  nm = tk[i] || '';
  if (nm.charAt(0) == '&') { s = 1; nm = nm.slice(1); }
  c = nm.charAt(0);
  if (c < 'A' || c > 'Z') return null;
  k = i + 1;
  while (k < tk.length && !isPlan(tk[k])) k++;
  if (k == tk.length) return null;
  pl = plan(tk[k]);
  if (!pl) return null;
  for (k++; k < tk.length; k++) {
    q = tk[k];
    if (q.charAt(0) == '@') { v = dur(q.slice(1)); if (v >= 0 && v <= 3599) { g = v; cl = 1; } }
    else if (q.charAt(0) == '+') { v = num(q.slice(1)); if (v >= 0 && v <= 99) st = v; }
    else if ((v = dur(q)) >= 0) { if (v <= 3599) g = v; }
    else if ((v = num(q)) >= 0) { if (v <= 999.5) w = v; }
  }
  return { n: nm, d: day, s: s, r: pl.r, m: pl.m, t: pl.t, w: w, g: g, c: cl, p: st };
}
