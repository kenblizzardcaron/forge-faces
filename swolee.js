// swolee: a weightlifting face. Each databank line is one exercise: name, plan, then optional rest, weight and step.
// Upload swolee.min.js, the built copy of this file.
const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND;
var settings = { kg: 0, bar: 45, rest: 90, quiet: 0 };
var PICK = 0, READY = 1, REST = 2, WORK = 3, REVIEW = 4, FREE = 5, mode = PICK;
var plan = [], days = [''], day = 0, ex = [], cur = 0, cfg = settings;
// longFired is a bitmask by button id; a flash holds its screen for flashTicks more seconds.
var longFired = 0, flashTicks = 0, flashMain = '', flashDay = '', flashColon = false, flashPM = false;
// The set in hand: reps on READY, the rest's end in whole seconds, the exercise logged last, and when (ms).
var reps = 0, endAt = 0, lastEx = 0, loggedAt = 0, cueLast = 9;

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
function parsePlan(p) {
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
// One databank line as a plain object, or null when it breaks a rule. Limits are checked here so no text can throw later.
function parseLine(text) {
  var tk = tokens(text), i = 0, k, c, nm, s = 0, day = '', pl, q, v, g = -1, cl = 0, w = 0, st = 0;
  if (tk[0] && tk[0].length == 1 && tk[0] >= 'A' && tk[0] <= 'G' && !isPlan(tk[1])) day = tk[i++];
  if (tk[i] == '&') { s = 1; i++; }
  nm = tk[i] || '';
  if (nm.charAt(0) == '&') { s = 1; nm = nm.slice(1); }
  c = nm.charAt(0);
  if (c < 'A' || c > 'Z') return null;
  k = i + 1;
  while (k < tk.length && !isPlan(tk[k])) k++;
  if (k == tk.length) return null;
  pl = parsePlan(tk[k]);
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
// Settings with one '=' line applied to a fresh copy. Unit sets its bar; bare numbers are bar, then rest.
function setup(text) {
  var c = copy(settings), tk = tokens(text), k, t, v, n = 0;
  tk[0] = tk[0].slice(1);
  for (k = 0; k < tk.length; k++) {
    t = tk[k];
    if (t == 'KG' || t == 'LB') { c.kg = t == 'KG' ? 1 : 0; c.bar = t == 'KG' ? 20 : 45; }
    else if (t == 'Q') c.quiet = 1;
    else if ((v = dur(t)) >= 0) { if (v <= 3599) c.rest = v; }
    else if ((v = num(t)) >= 0 && n++ < 2) {
      if (n == 1 ? v <= 999.5 : v <= 3599) c[n == 1 ? 'bar' : 'rest'] = v;
    }
  }
  return c;
}
// Rebuilds plan, days and cfg from the 10 databank entries; the last settings line wins.
function readPlan() {
  var i, t, l;
  plan = [];
  days = [];
  cfg = copy(settings);
  for (i = 0; i < 10; i++) {
    t = Ollee.databank(i) || '';
    if ((tokens(t)[0] || '').charAt(0) == '=') cfg = setup(t);
    else {
      l = parseLine(t);
      if (l) {
        plan.push(l);
        if (days.indexOf(l.d) < 0) days.push(l.d);
      }
    }
  }
  if (!days.length) days.push('');
}
// Opens one day's lines as copies with empty logs; an empty plan means free lifting.
function openDay(i) {
  var k, e;
  day = i % days.length;
  ex = [];
  for (k = 0; k < plan.length; k++) {
    if (plan[k].d == days[day]) { e = copy(plan[k]); e.l = []; ex.push(e); }
  }
  cur = 0;
  mode = plan.length ? PICK : FREE;
  if (days.length > 1) flash('   dAY', days[day] ? ' ' + lc(days[day]) : '  ', false, false);
}
function enter() {
  readPlan();
  openDay(0);
  draw();
}
// B D N R are lower case in names and day letters; the rest stay upper.
function lc(c) { return 'BDNR'.indexOf(c) >= 0 ? c.toLowerCase() : c; }
// Six cells: 4 and 5 letters start at cell 1, others right-align; only the first 6 letters show.
function lcdName(n) {
  var s = n.slice(0, 6), t = '', k;
  for (k = 0; k < s.length; k++) t += lc(s.charAt(k));
  return s.length == 4 || s.length == 5 ? (' ' + t + '      ').slice(0, 6) : ('      ' + t).slice(-6);
}
// Weight floored into 3 cells, then reps in 3; bodyweight (0) leaves the weight cells blank.
function lift(w, reps) {
  return (w ? ('   ' + Math.floor(w)).slice(-3) : '   ') + ('   ' + reps).slice(-3);
}
// Minutes in 2 cells, seconds in 2, then 2 blanks; the colon is drawn apart.
function mss(s) {
  return ('  ' + Math.floor(s / 60)).slice(-2) + ('0' + s % 60).slice(-2) + '  ';
}
function sec() { return Math.round(new Date().getTime() / 1000); }

// Sets every light each time, so nothing stays on from another screen.
function show(main, day, colon, lap, pm) {
  Ollee.drawMain(main);
  Ollee.drawDay(day);
  Ollee.drawColon(colon);
  Ollee.drawLap(lap);
  Ollee.drawPM(pm);
}
// The screen for the current mode; a flash replaces it until its ticks run out.
function draw() {
  var e = ex[cur], setNo = ('  ' + ((e ? e.l.length : 0) + 1)).slice(-2);
  if (flashTicks) show(flashMain, flashDay, flashColon, false, flashPM);
  else if (mode == PICK) show(lcdName(e.n), ('  ' + (cur + 1)).slice(-2), false, false, false);
  else if (mode == READY) show(lift(e.w, reps), setNo, false, false, e.w % 1 > 0);
  else if (mode == REST) show(mss(endAt - sec()), setNo, true, true, false);
  else if (mode == REVIEW) show(' donE ', '  ', false, false, false);
  else show(' FrEE ', '  ', false, false, false);
}
// Holds a screen for two clock seconds; a button release or exit() ends it sooner.
function flash(main, dayText, colon, pm) {
  flashTicks = 2; flashMain = main; flashDay = dayText; flashColon = colon; flashPM = pm;
}
// The next exercise after i that still has sets to do; i itself when there is no other.
function nextEx(i) {
  for (var k = 1; k < ex.length; k++) {
    var j = (i + k) % ex.length;
    if (ex[j].l.length < ex[j].r.length) return j;
  }
  return i;
}
// Reps after one L press on set i: down one (below 0 wraps to plan + 10); a max-rep last set goes up (past plan + 10 wraps to 0).
function step(n, line, i) {
  var p = line.r[i];
  if (line.m && i == line.r.length - 1) return n + 1 > p + 10 ? 0 : n + 1;
  return n - 1 < 0 ? p + 10 : n - 1;
}
// Sounds 3, 2, 1 short and 0 long, once per value; a new rest clears the memory.
function cue(left) {
  if (left > 3 || left == cueLast) return;
  cueLast = left;
  if (left > 0) Ollee.beepShort();
  else Ollee.beep();
}
// Ticks a flash down, counts a rest, and redraws only when the screen changes.
function clock_second() {
  var ended = flashTicks == 1;
  if (flashTicks) flashTicks--;
  if (mode == REST) {
    cue(endAt - sec());
    if (endAt <= sec()) phaseEnd();
  } else if (!ended) return;
  draw();
}
// READY shows the next set of cur with its planned reps; t is the second it became ready.
function ready(t) {
  reps = ex[cur].r[ex[cur].l.length];
  mode = READY;
}
function startEx() { ready(sec()); }
// The screen once a rest is over at t: READY if the coming exercise has sets logged, else PICK.
function proceed(t) {
  if (ex[cur].l.length) ready(t);
  else mode = PICK;
}
// Ends the current REST at endAt.
function phaseEnd() {
  if (mode == REST) proceed(endAt);
}
// Logs a set at the exercise's weight; the rest or next step is decided in afterSet.
function logSet(n) {
  ex[cur].l.push([n, ex[cur].w]);
  lastEx = cur;
  loggedAt = new Date().getTime();
  afterSet(sec());
}
// After a logged set at t: moves cur on when its exercise is done, then rests, or proceeds at once on a zero rest.
function afterSet(t) {
  var e = ex[lastEx], g = e.g < 0 ? cfg.rest : e.g, j;
  if (e.l.length == e.r.length) {
    j = nextEx(cur);
    if (j == cur) { finish(); return; }
    cur = j;
  }
  if (!g) { proceed(t); return; }
  mode = REST; endAt = t + g; cueLast = 9;
}
// Ends the workout: REVIEW when sets were logged, otherwise back to the start of the day.
function finish() {
  var k, logged = 0;
  for (k = 0; k < ex.length; k++) logged += ex[k].l.length;
  if (!logged) { openDay(day); return; }
  mode = REVIEW;
  flash(' donE ', '  ', false, false);
}
// L in a rest fixes the set just logged and flashes it, with the PM light on a half weight.
function fixSet() {
  var e = ex[lastEx], s = e.l[e.l.length - 1];
  s[0] = step(s[0], e, e.l.length - 1);
  flash(lift(s[1], s[0]), ('  ' + e.l.length).slice(-2), false, s[1] % 1 > 0);
}
// Acts on release. A hold's bit makes its release do nothing, and any other release ends a flash first.
// A ignores presses for 2 s after a logged set, on every screen.
function button(b, e) {
  if (e != E_UP) return;
  if (longFired & (1 << b)) { longFired &= ~(1 << b); return; }
  if (b == B_A && new Date().getTime() - loggedAt < 2000) return;
  flashTicks = 0;
  if (b == B_L) {
    if (mode == PICK) cur = nextEx(cur);
    else if (mode == READY) reps = step(reps, ex[cur], ex[cur].l.length);
    else if (mode == REST) fixSet();
  } else if (mode == PICK) startEx();
  else if (mode == READY) logSet(reps);
  else if (mode == REST) proceed(sec());
  draw();
}
// Holding A moves to the next workout day; the release then does nothing more.
function a_long() {
  if (!Ollee.active()) return;
  longFired |= 1 << B_A;
  if (mode == PICK && days.length > 1) openDay(day + 1);
  draw();
}
// Holding L is for a later screen; its release does nothing for now.
function l_long() {
  if (!Ollee.active()) return;
  longFired |= 1 << B_L;
  draw();
}
// The platform cancels timers on leave, so a press open at exit never gets its release.
function exit() { longFired = 0; flashTicks = 0; }
