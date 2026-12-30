// swolee: a weightlifting face. Each databank line is one exercise: name, plan, then optional rest, weight and step.
// Upload swolee.min.js, the built copy of this file.
const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND;
var settings = { kg: 0, bar: 45, rest: 90, quiet: 0 };
var PICK = 0, READY = 1, REST = 2, WORK = 3, REVIEW = 4, FREE = 5, mode = PICK;
var plan = [], days = [''], day = 0, ex = [], cur = 0, cfg = settings;
// longFired is a bitmask by button id; a flash holds its screen for flashTicks more seconds.
var longFired = 0, flashTicks = 0, flashMain = '', flashDay = '', flashPM = false, flashColon = false;
// Free lifting (no plan): count is the sets, freeRest the chosen rest in seconds (0 means cfg.rest).
var count = 0, freeRest = 0;
// The set in hand: reps on READY, the rest's end in whole seconds, the exercise logged last, and when (ms).
// clock0 is when A started the group, in whole seconds; clock lines rest from it.
var reps = 0, endAt = 0, lastEx = 0, loggedAt = 0, cueLast = 9, clock0 = 0;
// rolling is 1 once A has started a timed set; last is the workout just finished, for a later screen.
// menu is -1 when closed, else the item on top of mode: 0 up, 1 down, 2 next, 3 finish.
// page is the review screen shown; it counts from 0 and leaves past the last.
var rolling = 0, last = null, menu = -1, page = 0;
// plate is the open plates page (-1 closed); plateOff is 1 when the plates can't make the weight.
var plate = -1, plateOff = 0;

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
      if (n == 1 ? v <= 999.5 : (whole(t) >= 0 && v <= 3599)) c[n == 1 ? 'bar' : 'rest'] = v;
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
  if (!plan.length) ex.push({ n: '', d: '', s: 0, r: [], m: 0, t: 1, w: 0, g: -1, c: 0, p: 0, l: [] });
  cur = 0;
  lastEx = 0;
  mode = plan.length ? PICK : FREE;
  if (days.length > 1) flash('   dAY', days[day] ? ' ' + lc(days[day]) : '');
}
// Rereads only with nothing logged, so an edit can't orphan a set; a due phase then catches up quietly.
function enter() {
  if ((mode == PICK || mode == FREE) && !loggedSets()) { readPlan(); openDay(day); }
  catchUp();
  draw();
}
// B D N R are lower case in names and day letters; the rest stay upper.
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
function sec() { return Math.round(new Date().getTime() / 1000); }
// Plates per side for w, heaviest first as [size, count]; plateOff is 1 when the rest is left over.
function plates(w) {
  var sizes = cfg.kg ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5], rem = Math.max(0, (w - cfg.bar) / 2), out = [], k, n;
  for (k = 0; k < sizes.length; k++) {
    n = Math.floor(rem / sizes[k]);
    if (n) { out.push([sizes[k], n]); rem -= n * sizes[k]; }
  }
  plateOff = rem > 0;
  return out;
}

// Sets every light each time, so nothing stays on from another screen; an unpassed light is off.
function show(main, day, pm, colon, lap) {
  Ollee.drawMain(main);
  Ollee.drawDay(day);
  Ollee.drawColon(colon);
  Ollee.drawLap(lap);
  Ollee.drawPM(pm);
}
// The screen for the current mode; a flash replaces it until its ticks run out.
function draw() {
  var e = ex[cur], pg;
  if (flashTicks) show(flashMain, flashDay, flashPM, flashColon);
  else if (menu >= 0 && menu < 2) show(pad(Math.floor(e.w), 6), menu ? ' d' : ' U', e.w % 1 > 0);
  else if (menu >= 0) show(menu == 2 ? ' nEHt ' : ' End  ', '');
  else if (plate >= 0 && (pg = plates(e.w)[plate])) show(pad(pg[0] == 2.5 ? 2 : pg[0] == 1.25 ? '1 25' : pg[0], 6), pad(pg[1], 2), pg[0] == 2.5, false, plateOff);
  else if (mode == REVIEW) show.apply(null, pageAt(page));
  else if (mode == PICK) show(lcdName(e.n), cur + 1);
  else if (mode == READY) show(e.t ? mss(reps) : lift(e.w, reps), e.l.length + 1, !e.t && e.w % 1 > 0, e.t == 1);
  else if (live()) show(mss(endAt - sec()), plan.length ? e.l.length + 1 : count, false, true, mode == REST);
  else show(' FrEE ', count);
  syncSubs();
}
// A rest or work phase is running: the only mode with a clock to count.
function live() { return mode == REST || mode == WORK; }
// Minute ticks are held only while a phase runs, so they can catch it up off screen.
function syncSubs() {
  if (live()) Ollee.subscribe(E_CLOCK_MINUTE);
  else Ollee.unsubscribe(E_CLOCK_MINUTE);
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
function flash(main, dayText, pm, colon) {
  flashTicks = 2; flashMain = main; flashDay = dayText; flashPM = pm; flashColon = colon;
}
// The next exercise after i that still has sets to do; i itself when there is no other.
function nextEx(i) {
  for (var k = 1; k < ex.length; k++) {
    var j = (i + k) % ex.length;
    if (ex[j].l.length < ex[j].r.length) return j;
  }
  return i;
}
// Exercise i's group as [first, last]: its line and the s: 1 lines after it, within the day.
function groupOf(i) {
  var a = i, b = i;
  while (a > 0 && ex[a].s) a--;
  while (b + 1 < ex.length && ex[b + 1].s) b++;
  return [a, b];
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
  if (cfg.quiet) { Ollee.led_on(); Ollee.setTimeout(function () { Ollee.led_off(); }, 200); }
  else if (left > 0) Ollee.beepShort();
  else Ollee.beep();
}
// Ticks a flash down, counts a rest, and redraws only when the screen changes.
function clock_second() {
  var ended = flashTicks == 1;
  if (flashTicks) flashTicks--;
  if (live()) {
    cue(endAt - sec());
    catchUp();
  } else if (!ended) return;
  draw();
}
// Off screen, a due phase ends here with one beep; on screen clock_second does it.
function clock_minute() {
  if (Ollee.active()) return;
  if (catchUp() && !cfg.quiet) Ollee.beep();
  syncSubs();
}
// A timed set runs its planned seconds (reps) from t; a new work phase clears the beep memory.
function startWork(t) {
  mode = WORK; endAt = t + reps; cueLast = 9;
}
// READY shows the next set of cur with its planned reps; t is the second it became ready.
// While rolling, a timed set starts at t by itself.
function ready(t) {
  var e = ex[cur];
  reps = e.r[e.l.length];
  mode = READY;
  if (e.t && rolling) startWork(t);
}
// A starts the group at its exercise with the fewest logged sets among those with sets left.
function startEx() {
  var g = groupOf(cur), k, best = -1;
  rolling = 0;
  for (k = g[0]; k <= g[1]; k++) {
    if (ex[k].l.length < ex[k].r.length && (best < 0 || ex[k].l.length < ex[best].l.length)) best = k;
  }
  if (best >= 0) cur = best;
  clock0 = sec();
  ready(clock0);
}
// The screen once a rest is over at t: READY if cur has sets logged or is in the group just rested, else PICK.
function proceed(t) {
  var g = groupOf(lastEx);
  if (!plan.length) mode = FREE;
  else if (ex[cur].l.length || (cur >= g[0] && cur <= g[1])) ready(t);
  else mode = PICK;
}
// Ends the current REST at endAt, or a WORK phase with its full planned seconds, logged from endAt so times don't drift.
function phaseEnd() {
  plate = -1;
  if (mode == REST) proceed(endAt);
  else if (mode == WORK) logSet(reps, endAt);
}
// Logs a set at the exercise's weight, ending at t; the rest or next step is decided in afterSet.
function logSet(n, t) {
  var e = ex[cur];
  e.l.push([n, e.w]);
  lastEx = cur;
  loggedAt = new Date().getTime();
  afterSet(t);
}
// After a logged set at t: a later exercise in the group owing a set goes at once; else the group rests by its last line.
function afterSet(t) {
  var gr = groupOf(lastEx), n = ex[lastEx].l.length, L = ex[gr[1]], g = L.g < 0 ? cfg.rest : L.g, j = -1, k;
  for (k = lastEx + 1; k <= gr[1] && j < 0; k++) {
    if (ex[k].l.length < n && ex[k].l.length < ex[k].r.length) j = k;
  }
  if (j >= 0) { cur = j; ready(t); return; }
  for (k = gr[0]; k <= gr[1] && j < 0; k++) if (ex[k].l.length < ex[k].r.length) j = k;
  if (j < 0) { j = nextEx(lastEx); if (j == lastEx) { finish(); return; } }
  cur = j;
  if (L.c) clock0 += g;
  endAt = L.c ? clock0 : t + g;
  if (endAt <= t) { proceed(t); return; }
  mode = REST; cueLast = 9;
}
// Ends the workout: REVIEW when sets were logged, otherwise back to the start of the day.
function finish() {
  menu = -1;
  plate = -1;
  if (!loggedSets()) { openDay(day); return; }
  last = { d: days[day], x: ex };
  mode = REVIEW; page = 0;
  flash(' donE ', '');
}
// Review page p as [main, day, pm, colon], counted down through last.x; nothing past the last page.
function pageAt(p) {
  var k, j, e;
  for (k = 0; k < last.x.length; k++) {
    e = last.x[k];
    if (!e.l.length) continue;
    if (!p--) return [lcdName(e.n), k + 1, false, false];
    for (j = 0; j < e.l.length; j++) {
      if (!p--) return e.t ? [mss(e.l[j][0]), j + 1, false, true] : [lift(e.l[j][1], e.l[j][0]), j + 1, e.l[j][1] % 1 > 0, false];
    }
    if (e.p > 0 && e.l.length == e.r.length && e.l.every(function (s, n) { return s[0] >= e.r[n]; }) && !p--) return [' nE' + pad(Math.floor(e.w + e.p), 3), '', (e.w + e.p) % 1 > 0, false];
  }
}
// L in a rest fixes the set just logged and flashes it, with the PM light on a half weight.
function fixSet() {
  var e = ex[lastEx], s = e.l[e.l.length - 1];
  s[0] = step(s[0], e, e.l.length - 1);
  flash(lift(s[1], s[0]), e.l.length, s[1] % 1 > 0);
}
// Acts on release. A hold's bit makes its release do nothing, and any other release ends a flash first.
// A ignores presses for 2 s after a logged set, on every screen.
// The gap is taken both ways: the watch's clock is local time and can step back.
function button(b, e) {
  if (e != E_UP) return;
  if (longFired & (1 << b)) { longFired &= ~(1 << b); return; }
  if (b == B_A && Math.abs(new Date().getTime() - loggedAt) < 2000) return;
  flashTicks = 0;
  if (menu >= 0) {
    if (b == B_L) menu = (menu + 1) % 4;
    else menuDo();
  } else if (plate >= 0) {
    plate++;
    if (plate >= plates(ex[cur].w).length) plate = -1;
  } else if (mode == REVIEW) {
    // Past the last page L leaves too; the next day after the one reviewed, or the first if its letter is gone.
    if (b == B_L) page++;
    if (b == B_A || !pageAt(page)) { readPlan(); openDay(days.indexOf(last.d) + 1); }
  } else if (b == B_L) {
    if (mode == FREE) pickRest();
    else if (mode == PICK) cur = nextEx(cur);
    else if (mode == READY && !ex[cur].t) reps = step(reps, ex[cur], ex[cur].l.length);
    else if (mode == REST && !ex[lastEx].t) fixSet();
  } else if (mode == PICK) startEx();
  else if (mode == FREE) freeSet();
  else if (mode == READY) {
    if (ex[cur].t) { rolling = 1; startWork(sec()); }
    else logSet(reps, sec());
  }
  else if (mode == WORK) logSet(reps - (endAt - sec()), sec());
  else if (mode == REST) proceed(sec());
  draw();
}
// Menu A: a weight step (kept within 0 to 999), next exercise, or finish.
function menuDo() {
  var e = ex[cur], st = cfg.kg ? 2.5 : 5;
  if (menu == 0) e.w = Math.min(999, e.w + st);
  else if (menu == 1) e.w = Math.max(0, e.w - st);
  else if (menu == 2) { cur = nextEx(cur); mode = PICK; menu = -1; }
  else finish();
}
// Free lifting: L picks the next longer rest than the current one (30 after the longest) and flashes it.
function pickRest() {
  var v = [30, 60, 90, 120, 180, 300], c = freeRest || cfg.rest, k;
  for (k = 0; k < v.length && v[k] <= c; k++);
  freeRest = k < v.length ? v[k] : 30;
  flash(mss(freeRest), count, false, true);
}
// Free lifting: A counts a set and rests, then proceed returns to FREE.
function freeSet() {
  count++;
  loggedAt = new Date().getTime();
  mode = REST; endAt = sec() + (freeRest || cfg.rest); cueLast = 9;
}
// Holding A moves to the next workout day; the release then does nothing more.
function a_long() {
  if (!Ollee.active()) return;
  longFired |= 1 << B_A;
  if (menu < 0 && plate >= 0) plate = -1;
  else if (menu < 0 && mode == PICK && days.length > 1 && !loggedSets()) openDay(day + 1);
  else if (menu < 0 && (mode == READY || mode == REST) && ex[cur].w > 0) {
    if (plates(ex[cur].w).length) plate = 0;
    else flash('   bAr', '');
  }
  draw();
}
// Holding L opens the menu, or the review of last from PICK; its release does nothing.
function l_long() {
  if (!Ollee.active()) return;
  longFired |= 1 << B_L;
  plate = -1;
  if (menu >= 0) menu = -1;
  else if (mode == PICK && !loggedSets()) {
    if (last) { mode = REVIEW; page = 0; }
    else flash('no LOG', '');
  } else if (!plan.length) count = 0;
  else if (mode != REVIEW && mode != FREE) menu = 0;
  draw();
}
// The platform cancels timers on leave, so a press open at exit never gets its release.
function exit() { longFired = 0; flashTicks = 0; if (cfg.quiet) Ollee.led_off(); }
