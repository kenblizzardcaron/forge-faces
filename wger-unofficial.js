// wger for Ollee (unofficial): a simple workout face. The phone page packs the workout into the databank.
// Unofficial: no connection to the wger project. Upload wger-unofficial.min.js, the built copy of this file.
const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND + E_BLE_RX;
var settings = { rest: 90, quiet: 0 };
var PICK = 0, READY = 1, REST = 2, WORK = 3, DONE = 4, FREE = 5, mode = PICK;
var plan = [], ex = [], cur = 0, cfg = settings, hash = 0;
// The databank's text while a plan is read, the place in it, and the bits taken from it but not used yet.
var text = '', at = 0, acc = 0, spare = 0;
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

// Shallow copy, so an ex entry or cfg never shares an object with plan or settings.
function copy(o) {
  var c = {}, k;
  for (k in o) c[k] = o[k];
  return c;
}
// Whole number from digits only; '' and anything else give -1.
function whole(t) { return t && +t >= 0 ? +t : -1; }
// The next n bits (17 at most) of the plan: every two characters of text hold 13.
function bits(n) {
  while (spare < n) { acc = acc * 8192 + pair(at); at += 2; spare += 13; }
  spare -= n;
  n = acc >> spare;
  acc -= n << spare;
  return n;
}
function pair(i) { return (text.charCodeAt(i) - 33) * 94 + text.charCodeAt(i + 1) - 33; }
// Rebuilds plan, hash and cfg from the databank; tools/wger-code.js writes it and docs/wger-for-developers.md explains it.
// The checksum keeps the owner's own notes from being read as a workout. A weight or rest holds until the next one.
function readPlan() {
  var i, e, k, r, up, w = 0, g = 90, p = 3;
  plan = [];
  cfg = copy(settings);
  text = Ollee.databank(0) || '';
  k = text.charCodeAt(0) - 33;
  for (i = 1; i < k && i < 10; i++) text += Ollee.databank(i);
  hash = acc = spare = 0;
  for (i = 3; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 65521;
  if (!(k > 0 && k < 11) || text.length < 5 || pair(1) != hash % 8836) return;
  at = 3;
  cfg.auto = bits(1);
  cfg.quiet |= bits(1);
  cfg.kg = bits(1);
  cfg.total = bits(1) && bits(13);
  do {
    e = { n: '', s: 0, r: [], m: 0, t: 0, w: [], g: [], c: 0 };
    while (e.n.length < 6 && (k = bits(5))) e.n += String.fromCharCode(64 + k);
    if (bits(1)) { e.s = bits(1); e.t = bits(1); e.m = bits(1); e.c = bits(1); }
    if (bits(1)) p = bits(6);
    e.p = p;
    do {
      k = bits(1) ? bits(6) : bits(2);
      up = k && bits(1) ? bits(1) * 2 - 1 : 0;
      r = bits(1) ? bits(12) : bits(5);
      if (bits(1)) w = bits(1) ? bits(17) / 100 : bits(8) * 2.5;
      if (bits(1)) g = bits(1) ? bits(12) : bits(5) * 15;
      for (; k >= 0; k--) { e.r.push(r); e.w.push(w); e.g.push(g); r += up; }
    } while (bits(1));
    plan.push(e);
  } while (bits(1));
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
  // The name shows first, since the watch can only label a face FA, FB or FC; never over a workout.
  if (mode == FREE || mode == DONE || (mode == PICK && !startedAt)) { flash(' WGEr ', ''); flashTicks = 3; }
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
// 'E02': its exercise 2, planned sets then reps done, and w if a weight was changed; 'W02': the weights. 'K' + start: saved, drop it. 'P': a new plan is in the databank; 'no' if it can't be read.
function ble_rx(d) {
  var c = d.charAt(0), w = done[whole(d.charAt(1))], e, k;
  if (c == '?') reply('wger6,' + done.length);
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
    reply(!k ? 'busy' : plan.length ? 'ok' : 'no');
  } else reply('no');
  if (Ollee.active()) draw();
}
// Lets the phone collect a workout from any screen.
function init() { Ollee.subscribe(E_BLE_RX); }
// The platform cancels timers on leave, so a press open at exit never gets its release.
function exit() { longFired = 0; flashTicks = 0; if (cfg.quiet) Ollee.led_off(); }
