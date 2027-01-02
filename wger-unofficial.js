// wger for Ollee (unofficial): a simple workout face. Each databank line is one exercise: name, plan, then optional rest and weight.
// Unofficial: no connection to the wger project. Upload wger-unofficial.min.js, the built copy of this file.
const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND + E_BLE_RX;
var settings = { rest: 90, quiet: 0 };
var PICK = 0, READY = 1, REST = 2, WORK = 3, DONE = 4, FREE = 5, mode = PICK;
var plan = [], ex = [], cur = 0, cfg = settings, hash = 0;
// longFired is a bitmask by button id; a flash holds its screen (main, day, weight, colon) for flashTicks more seconds.
var longFired = 0, flashTicks = 0, flashed = [];
// Free lifting (no plan): count is the sets, freeRest the chosen rest in seconds (0 means cfg.rest).
var count = 0, freeRest = 0;
// The set in hand: reps on READY, the rest's end in whole seconds, the exercise logged last, and when (ms).
// clock0 is when A started the group, in whole seconds; clock lines rest from it.
var reps = 0, endAt = 0, lastEx = 0, loggedAt = 0, cueLast = 9, clock0 = 0;
// rolling is 1 once A has started a timed set; startedAt is the workout's first A, in seconds.
var rolling = 0, startedAt = 0;
// due is when a workout with a finish time should end, in seconds.
var due = 0;
// Overlays on top of mode: pausedAt (seconds, 0 when running), ask 1 while confirming the end, fix 1 while editing the last set.
var pausedAt = 0, ask = 0, fix = 0, blink = 0;
// Finished workouts the phone hasn't collected, oldest first: i start, e end, h the plan's hash, x the exercises.
var done = [];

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
  var c = copy(settings), tk = tokens(text.slice(1)), k, t, v, n = 0;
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
// Takes one exercise or settings text into the plan; the hash lets the phone recognise the plan it sent.
function take(t) {
  var k, l, p = plan[plan.length - 1];
  if (t.charAt(0) == '=') cfg = setup(t);
  else if ((l = parseLine(t))) {
    for (k = 0; k < t.length; k++) hash = (hash * 31 + t.charCodeAt(k)) % 65521;
    if (continues(p, l)) { p.r = p.r.concat(l.r); p.w = p.w.concat(l.w); p.g = p.g.concat(l.g); p.m = l.m; }
    else plan.push(l);
  }
}
// Rebuilds plan, hash and cfg from the 10 databank entries. An entry starting with > carries on the one before it,
// and ; parts exercises, so the phone can pack a long workout.
function readPlan() {
  var i, t = '', u;
  plan = [];
  hash = 0;
  cfg = copy(settings);
  for (i = 0; i < 11; i++) {
    u = i < 10 && Ollee.databank(i) || '';
    if (u.charAt(0) == '>') t += u.slice(1);
    else { t.split(';').forEach(take); t = u; }
  }
}
// Starts over with empty logs; an empty plan means free lifting.
function open() {
  var k, e;
  ex = [];
  for (k = 0; k < plan.length; k++) { e = copy(plan[k]); e.l = []; ex.push(e); }
  if (!plan.length) ex.push({ t: 1, r: [], l: [] });
  cur = lastEx = pausedAt = ask = fix = startedAt = 0;
  mode = plan.length ? PICK : FREE;
}
// Rereads only before a workout starts, so an edit can't orphan a set; a due phase then catches up quietly.
function enter() {
  if (mode == FREE || (mode == PICK && !startedAt)) { readPlan(); open(); }
  catchUp();
  draw();
}
// B D N R are lower case in names; the rest stay upper.
function lc(c) { return 'BDNR'.indexOf(c) >= 0 ? c.toLowerCase() : c; }
// Right-aligns v in n cells (n up to 6); the drawing calls take numbers too, so this is for line text.
function pad(v, n) { return ('      ' + v).slice(-n); }
// Six cells: 4 and 5 letters start at cell 1, others right-align; only the first 6 letters show.
function lcdName(n) {
  var s = n.slice(0, 6), t = s.split('').map(lc).join('');
  return s.length == 4 || s.length == 5 ? (' ' + t + '      ').slice(0, 6) : pad(t, 6);
}
// Weight floored into 3 cells, then reps in 3; bodyweight (0) leaves the weight cells blank.
function lift(w, reps) { return pad(w ? Math.floor(w) : '', 3) + pad(reps, 3); }
// Minutes in 2 cells, seconds in 2, then 2 blanks; the colon is drawn apart.
function mss(s) { return pad(Math.floor(s / 60), 2) + ('0' + s % 60).slice(-2) + '  '; }
function now() { return new Date().getTime(); }
function sec() { return Math.round(now() / 1000); }

// Sets every light each time, so nothing stays on from another screen; PM lights for a half weight w.
function show(main, day, w, colon, lap) {
  Ollee.drawMain(main);
  Ollee.drawDay(day);
  Ollee.drawColon(colon);
  Ollee.drawLap(lap);
  Ollee.drawPM(w % 1 > 0);
}
// The screen for the current mode; a flash or an overlay replaces it.
function draw() {
  var e = ex[cur], f = ex[lastEx], n = f.l.length, i = e.l.length, w = e.w && e.w[i];
  if (flashTicks) show.apply(null, flashed);
  else if (ask) show(' End  ', '');
  // The number being fixed blinks: reps, or the weight (3).
  else if (fix) show(lift(blink && fix > 2 ? 0 : f.l[n - 1][1], blink && fix < 3 ? '' : f.l[n - 1][0]), n, f.l[n - 1][1]);
  else if (pausedAt) show('PAUSE', plan.length ? i + 1 : count);
  else if (mode == DONE) show(done.length ? ' donE ' : ' SAVEd', done.length || '');
  else if (mode == PICK) show(lcdName(e.n), cur + 1);
  else if (mode == READY) show(e.t ? mss(reps) : lift(w, reps), i + 1, e.t ? 0 : w, e.t == 1);
  else if (live() && hands() && !e.t) {
    // Hands-free also shows the reps, and in a rest a weight takes turns with the clock.
    n = endAt - sec();
    if (mode == REST && w && n % 4 > 1) show(lift(w, e.r[i]), i + 1, w, false, true);
    else show(mss(n).slice(0, 4) + (e.r[i] > 99 ? '  ' : pad(e.r[i], 2)), i + 1, 0, true, mode == REST);
  }
  else if (live()) show(mss(endAt - sec()), plan.length ? i + 1 : count, 0, true, mode == REST);
  else show(' FrEE ', count);
  syncSubs();
}
// Hands-free: sets run by themselves at their pace; only a workout can, not free lifting.
function hands() { return cfg.auto && plan.length; }
// A rest or work phase is running: the only mode with a clock to count.
function live() { return !pausedAt && (mode == REST || mode == WORK); }
// Minute ticks are held only while a phase runs, so they can catch it up off screen.
function syncSubs() {
  Ollee[live() ? 'subscribe' : 'unsubscribe'](E_CLOCK_MINUTE);
}
// Ends every phase that is due, each from the last one's end; returns 1 if any ended.
function catchUp() {
  var did = 0;
  while (live() && endAt <= sec()) { phaseEnd(); did = 1; }
  return did;
}
// Sets logged across the day's exercises.
function loggedSets() {
  var k, n = 0;
  for (k = 0; k < ex.length; k++) n += ex[k].l.length;
  return n;
}
// Holds a screen for two clock seconds; a button release or exit() ends it sooner.
function flash(main, dayText, w, colon) {
  flashTicks = 2; flashed = [main, dayText, w, colon];
}
// First exercise from a to b with fewer than n logged sets and sets left, else -1; 99 means any.
function owes(a, b, n) {
  for (var k = a; k <= b; k++) if (ex[k].l.length < n && ex[k].l.length < ex[k].r.length) return k;
  return -1;
}
// The next exercise after i that still has sets to do, wrapping round; -1 when the day is done.
function nextEx(i) {
  var j = owes(i + 1, ex.length - 1, 99);
  return j < 0 ? owes(0, i, 99) : j;
}
// Exercise i's group as [first, last]: its line and the s: 1 lines after it, within the day.
function groupOf(i) {
  var a = i, b = i;
  while (a > 0 && ex[a].s) a--;
  while (b + 1 < ex.length && ex[b + 1].s) b++;
  return [a, b];
}
// Fixing the last set: up is 1 for more, -1 for less. A new weight also goes to the sets still to do at the old one.
function adjust(up) {
  var e = ex[lastEx], i = e.l.length - 1, s = e.l[i], was = s[1];
  if (fix < 3) s[0] = Math.max(0, Math.min(300, s[0] + up));
  else {
    s[1] = Math.max(0, Math.min(995, was + up * (cfg.kg ? 2.5 : 5)));
    e.d = 1;
    for (i++; i < e.w.length; i++) if (e.w[i] == was) e.w[i] = s[1];
  }
  blink = 0;
}
// A max-rep set's count goes up with a tap; everything else goes down. Holding L goes the other way.
function tapUp() {
  var e = ex[lastEx];
  return fix < 3 && e.m && e.l.length == e.r.length ? 1 : -1;
}
// Sounds 3, 2, 1 short and 0 long, once per value; a new rest clears the memory.
// Hands-free reps end on the long one alone, so 3-2-1 always means a set is about to start.
function cue(left) {
  if (left > 3 || left == cueLast || (left > 0 && mode == WORK && !ex[cur].t)) return;
  cueLast = left;
  ping(left > 0);
}
function ping(short) {
  if (cfg.quiet) { Ollee.led_on(); Ollee.setTimeout(function () { Ollee.led_off(); }, 200); }
  else if (short) Ollee.beepShort();
  else Ollee.beep();
}
// n more long beeps: hands-free says the workout is over.
function chime(n) {
  if (n) Ollee.setTimeout(function () { ping(); chime(n - 1); }, 400);
}
// Ticks a flash down, blinks the set being fixed, counts a rest, and redraws only when the screen changes.
function clock_second() {
  var ended = flashTicks == 1;
  if (flashTicks) flashTicks--;
  blink = fix && !blink;
  if (live()) {
    cue(endAt - sec());
    catchUp();
  } else if (!ended && !fix) return;
  draw();
}
// Off screen, a due phase ends here with one beep; on screen clock_second does it.
function clock_minute() {
  if (Ollee.active()) return;
  if (catchUp() && !cfg.quiet) Ollee.beep();
  syncSubs();
}
// Starts a phase that ends at end (seconds); a new phase clears the beep memory.
function run(m, end) {
  mode = m; endAt = end; cueLast = 9;
}
// READY shows the next set of cur with its planned reps; t is the second it became ready.
// While rolling, a timed set starts at t by itself; hands-free, every set does.
function ready(t) {
  var e = ex[cur];
  reps = e.r[e.l.length];
  mode = READY;
  if (hands() || (e.t && rolling)) run(WORK, t + reps * (e.t ? 1 : e.p));
}
// A starts the group at its exercise with the fewest logged sets among those with sets left.
function startEx() {
  var g = groupOf(cur), n = 1, best = -1;
  rolling = 0;
  for (; best < 0 && n < 99; n++) best = owes(g[0], g[1], n);
  if (best >= 0) cur = best;
  clock0 = sec() + (hands() ? 5 : 0);
  if (!startedAt) { startedAt = clock0; due = clock0 + cfg.total; }
  // Hands-free gives 5 seconds to get in place.
  if (hands()) run(REST, clock0);
  else ready(clock0);
}
// The screen once a rest is over at t: READY if cur has sets logged or is in the group just rested, else PICK.
function proceed(t) {
  var g = groupOf(lastEx);
  if (!plan.length) mode = FREE;
  else if (hands() || ex[cur].l.length || (cur >= g[0] && cur <= g[1])) ready(t);
  else mode = PICK;
}
// Ends the current REST at endAt, or a WORK phase with its full planned seconds, logged from endAt so times don't drift.
function phaseEnd() {
  if (mode == REST) proceed(endAt);
  else if (mode == WORK) logSet(reps, endAt);
}
// Logs a set at the exercise's weight, ending at t; the rest or next step is decided in afterSet.
function logSet(n, t) {
  var e = ex[cur];
  e.l.push([n, e.w[e.l.length]]);
  lastEx = cur;
  loggedAt = now();
  afterSet(t);
  // A max-rep set asks for its count straight away.
  fix = +(e.m && e.l.length == e.r.length);
}
// The rest that ends the workout on time: what's left after t, less the work still to do, shared by the rests left.
// A group rests once a round, so its rests are the most sets any of its lines has left.
function share(t) {
  var left = due - t, n = 0, most = 0, k, j, e;
  for (k = 0; k < ex.length; k++) {
    e = ex[k];
    if (!e.s) { n += most; most = 0; }
    most = Math.max(most, e.r.length - e.l.length);
    for (j = e.l.length; j < e.r.length; j++) left -= e.r[j] * (e.t ? 1 : e.p);
  }
  return Math.max(15, Math.floor(left / (n + most)));
}
// After a logged set at t: a later exercise in the group owing a set goes at once; else the group rests by its last line.
function afterSet(t) {
  var gr = groupOf(lastEx), n = ex[lastEx].l.length, l = ex[gr[1]], g = l.g[Math.min(n, l.r.length) - 1], j = owes(lastEx + 1, gr[1], n);
  if (j >= 0) { cur = j; ready(t); return; }
  if (g < 0) g = cfg.rest;
  j = owes(gr[0], gr[1], 99);
  if (j < 0) j = nextEx(lastEx);
  if (j < 0) { finish(); return; }
  cur = j;
  g = cfg.total > 0 ? t + share(t) : l.c ? clock0 += g : t + g;
  if (g <= t) { proceed(t); return; }
  run(REST, g);
}
// Ends the workout and keeps it for the phone, the newest three at most; with nothing logged it just starts over.
function finish() {
  ask = pausedAt = 0;
  if (!loggedSets()) { open(); return; }
  if (hands() && Ollee.active() && mode == WORK && endAt <= sec()) chime(2);
  done.push({ i: startedAt, e: sec(), h: hash, x: ex });
  if (done.length > 3) done.shift();
  mode = DONE;
}
// Pauses, or carries on with every clock moved by the time away.
function pause() {
  var d = Math.max(0, sec() - pausedAt);
  if (!pausedAt) { pausedAt = sec(); return; }
  endAt += d;
  clock0 += d;
  due += d;
  pausedAt = 0;
}
// Acts on release. A hold's bit makes its release do nothing, and any other release ends a flash first.
// A ignores presses for 2 s after a logged set, on every screen.
// The gap is taken both ways: the watch's clock is local time and can step back.
function button(b, e) {
  if (e != E_UP) return;
  if (longFired & (1 << b)) { longFired &= ~(1 << b); return; }
  if (b == B_A && Math.abs(now() - loggedAt) < 2000) return;
  flashTicks = 0;
  if (ask) {
    if (b == B_A) finish();
    ask = 0;
  } else if (fix) {
    if (b == B_L) adjust(tapUp());
    else { fix = fix == 2 ? 3 : 0; blink = 0; }
  } else if (pausedAt) pause();
  else if (b == B_L) {
    if (mode == FREE) pickRest();
    else if (mode == PICK) cur = nextEx(cur);
    else if (mode != DONE) pause();
  } else if (mode == DONE) { readPlan(); open(); }
  else if (mode == PICK) startEx();
  else if (mode == FREE) freeSet();
  else if (mode == READY) {
    if (ex[cur].t) { rolling = 1; ready(sec()); }
    else logSet(reps, sec());
  }
  // A rep set ended early still counts in full; holding A corrects it.
  else if (mode == WORK) logSet(reps - (ex[cur].t ? endAt - sec() : 0), sec());
  else proceed(sec());
  draw();
}
// Free lifting: L picks the next longer rest than the current one (30 after the longest) and flashes it.
function pickRest() {
  var c = freeRest || cfg.rest;
  freeRest = [30, 60, 90, 120, 180, 300].filter(function (v) { return v > c; })[0] || 30;
  flash(mss(freeRest), count, 0, true);
}
// Free lifting: A counts a set and rests, then proceed returns to FREE.
function freeSet() {
  count++;
  loggedAt = now();
  run(REST, sec() + (freeRest || cfg.rest));
}
// Holding A edits the last set: its reps, then its weight if it has one (2, then 3). L changes, A keeps. Not for timed sets, or once the phone has the workout.
function a_long() {
  var e = ex[lastEx], n = e.l.length;
  if (!Ollee.active()) return;
  longFired |= 1 << B_A;
  if (!ask && !e.t && n && (mode != DONE || done.length)) fix = e.l[n - 1][1] ? 2 : 1;
  draw();
}
// Holding L asks whether to finish: A ends the workout, L carries on. While fixing a set it means more. Free lifting goes back to no sets.
function l_long() {
  if (!Ollee.active()) return;
  longFired |= 1 << B_L;
  if (fix) adjust(-tapUp());
  else if (!plan.length) { count = pausedAt = 0; mode = FREE; }
  else if (startedAt && mode != DONE) ask = 1;
  draw();
}
// Sends one line to the phone, with its length so a cut one is noticed.
function reply(s) { Ollee.send(s + '~' + s.length + '\n'); }
// The phone asks one thing at a time. '?': how many workouts wait. 'G0': one's start, end, plan and exercise count.
// 'E02': its exercise 2, planned sets then reps done, and w if a weight was changed; 'W02': the weights. 'K' + start: saved, drop it. 'P': a new plan is in the databank.
function ble_rx(d) {
  var c = d.charAt(0), w = done[whole(d.charAt(1))], e, k;
  if (c == '?') reply('wger5,' + done.length);
  else if (c == 'G' && w) reply([w.i, w.e, w.h, w.x.length].join());
  else if (c == 'E' && w && (e = w.x[whole(d.slice(2))])) reply(e.r.length + ':' + e.l.map(function (s) { return s[0]; }).join() + (e.d ? 'w' : ''));
  else if (c == 'W' && w && (e = w.x[whole(d.slice(2))])) reply(e.l.map(function (s) { return s[1]; }).join());
  else if (c == 'K') {
    for (k = done.length; k--;) if (done[k].i == d.slice(1)) done.splice(k, 1);
    if (!done.length) fix = 0;
    reply('ok');
  } else if (c == 'P') {
    k = mode == DONE || mode == FREE || !startedAt;
    if (k) { readPlan(); open(); }
    reply(k ? 'ok' : 'busy');
  } else reply('no');
  if (Ollee.active()) draw();
}
// Lets the phone collect a workout from any screen.
function init() { Ollee.subscribe(E_BLE_RX); }
// The platform cancels timers on leave, so a press open at exit never gets its release.
function exit() { longFired = 0; flashTicks = 0; if (cfg.quiet) Ollee.led_off(); }
