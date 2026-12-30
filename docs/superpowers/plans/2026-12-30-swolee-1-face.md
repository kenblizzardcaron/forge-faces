# Swolee Phase 1: The Face Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `swolee.js`, a lifting face that reads workouts from the databank, coaches sets and rests, and logs what was lifted.

**Architecture:** One ES5 file in the style of `fastzone.js`: top-level state, a `draw()` that renders from state, buttons that act on release. Time is whole seconds from the clock (`sec()`), and one function, `phaseEnd()`, moves a rest or timed set on, so the on-screen tick, the off-screen minute and coming back to the face all share it.

**Tech Stack:** Forge (Espruino ES5), `tools/harness.js` + `node --test`, terser via `build.js`.

**Spec:** `docs/superpowers/specs/2026-12-30-swolee-design.md`. Sync, records and keeping several unsynced workouts are phase 3: until then nothing can collect them, so this phase keeps the last finished workout.

**Needs first:** Phase 0 Tasks 1–3, and its watch check Steps 1–3 passed.

**Delegation:** Tasks 1–11 are haiku subagent units gated by `node --test` (Task 11 also by `node build.js`). Task 12 is controller (Opus) work: guide, visual check, Ken's workouts, the post.

## Global Constraints

- Branch `swolee`. No pushes 9 AM–5 PM MT, Mon–Fri. No PRs.
- ES5: `var` and `function` (only `subscribe` is `const`). Hooks are top-level functions. **No regular expressions**, no `setInterval`.
- Espruino runs code as it reads it, so functions aren't hoisted: nothing at top level may call a function declared below it. No labels, and keep a `return` value on the `return` line.
- `swolee.min.js` ≤ **6900 bytes** in this phase.
- An uncaught error disables the face: no databank text may ever throw.
- Property names aren't shortened by the minifier, so a line uses only the one-letter keys below.
- Main is 6 cells; the colon sits after cell 1. Day digits: the left cell shows only 1–3 or blank.
- The screen ticks from `clock_second()`, never a timer. The only `Ollee` timer is the 200 ms light flash.
- Comments: why, not what, ≤ 3 lines.

**A line** (made by `parseLine`): `n` name, `d` day letter or `''`, `s` 1 if superset with the line above, `r` array of planned reps (seconds if timed), `m` 1 if the last set is max reps, `t` 1 if timed, `w` weight (0 = bodyweight), `g` rest seconds (-1 = default), `c` 1 if sets start on the clock every `g` seconds, `p` step. A line in today's workout also has `l`, its logged sets as `[reps, weight]`.

**Modes:** `var PICK = 0, READY = 1, REST = 2, WORK = 3, REVIEW = 4, FREE = 5, mode = PICK;`

## Review Focus

1. A databank full of other things (Tally commands, locker codes, dates) must not become exercises (Task 2 test `other people's databank lines are ignored`).
2. Weights typed with a unit, like `225lb` or `100kgs`, must keep the number, not turn into bodyweight or a rest (Task 1 cases).
3. A double press of A must not log the set and skip the rest (Task 4 test `a second press right after logging keeps the rest`).
4. A hold must never also log a set or change reps (Tasks 3, 8 and 9 tests).
5. The databank edited in the Ollee app mid-workout must not change the workout in progress (Task 7 test `an edit mid-workout waits`).

---

### Task 1: The line parser and its shared cases

**Files:** Create: `swolee.js`, `test/swolee-lines.json`, `test/swolee-parse.test.js`, `test/swolee-helpers.js`. Modify: `build.js` (`FACES` gains `'swolee'`)

**Interfaces:** Produces
- `parseLine(text: string) -> line | null`; `dur(tok) -> seconds | -1` for `m:ss` (ss < 60) or `10s`; `whole(tok) -> integer | -1` for digits only
- `const subscribe = E_BUTTONS + E_A_LONG + E_L_LONG + E_CLOCK_SECOND;` and `var settings = { kg: 0, bar: 45, rest: 90, quiet: 0 };` on one line (`face-build.js` rewrites it)
- `test/swolee-helpers.js`: `load(lines) -> w` = `loadFace('swolee.js', { databank: lines })`
- `test/swolee-lines.json`: `[{ "line": "...", "want": null | {line} }]`. The web app will run the same file.

Rules the cases can't show on their own: tokens split on spaces, blanks dropped, upper-cased. A lone `A`–`G` first token is the day, unless the next token is already a PLAN. The name is the first word after it and must start with a letter (after an optional `&`, with or without a space); extra words before the PLAN are ignored. After the PLAN, a token starting `@` is a clock start, `+` a step, one `dur()` accepts is the rest, one starting with a digit and holding only digits, `.`, `,` and the letters of LB/LBS/KG/KGS is the weight (a comma counts as the decimal point), and anything else is ignored, so a mistyped `3:60` can't replace the weight. A step reads halves the same way (`+2.5`). Limits, else `null`: 1–39 sets, 1–99 reps, 1–3599 timed seconds; a range has at most 10 sets, and a timed plan can't end in `+`. Weight is 0–999.5, rest 0–3599, step 0–99; out of range means the token is ignored.

- [ ] **Step 1:** Write `swolee-lines.json` with these cases, each `want` spelled out in full:

| Line | Want (keys not listed: `d ''`, `s m t w c p` 0, `g` -1) |
| --- | --- |
| `SQUAT 5x5 225 3:00` | n SQUAT, r [5,5,5,5,5], w 225, g 180 |
| `a squat 5X5 225 3:00` | the same, d A |
| `A CURL 3x12+ 30 1:00` | d A, n CURL, r [12,12,12], m 1, w 30, g 60 |
| `&DIPS 2x8` | s 1, n DIPS, r [8,8] |
| `TABATA 8x20s 10s` | t 1, r eight 20s, g 10 |
| `DIPS 8,7,6,5,4 @2:15` | r [8,7,6,5,4], c 1, g 135 |
| `SQUAT 17-13 @2:15` | r [17,16,15,14,13], c 1, g 135 |
| `PRESS 4-6 97.5 +5` | r [4,5,6], w 97.5, p 5 |
| `BENCH PRESS 5x5 225lb` | n BENCH, w 225 |
| `ROW 3x8 100kgs 0s` | w 100, g 0 |
| `SQUAT 3x5 100 +2.5` | w 100, p 2.5 |
| `ROW 5x5 97,5` | w 97.5 |
| `SQUAT 5x5 225 3:60` | w 225, g -1 |
| `ROW 5x5 135 3x8` | w 135 |
| `B & DIPS 3x8` | d B, s 1, n DIPS |
| `T BAR 3x8` / `A 3x8` | n T / n A, d '' |
| `SQUAT`, `` (empty), `5x5 225`, `ROW 0x5`, `ROW 40x5`, `ROW 3x100`, `ROW 5x`, `ROW 5,,5`, `PIN 12-34`, `12-25 09:00 xmas`, `08:00 -4 22:00 water`, `2020-03-01 sober`, `FAST 16 20:00`, `MO 07:30 gym`, `=KG 20 90` | null |

- [ ] **Step 2:** Test: for every case, `assert.deepEqual(JSON.parse(JSON.stringify(w.ctx.parseLine(c.line))), c.want, c.line)`. Run `node --test test/swolee-parse.test.js`. Expected: FAIL, file not found.
- [ ] **Step 3:** Implement. Run again. Expected: PASS.
- [ ] **Step 4:** Commit `swolee: workout line parser`.

### Task 2: Reading the databank

**Files:** Modify: `swolee.js`. Test: `test/swolee-plan.test.js`

**Interfaces:** Produces `readPlan()`, which sets `plan: line[]`, `days: string[]` (letters in order of first appearance; `['']` when none are used) and `cfg` (a copy of `settings` with the settings line applied: `=`, then `KG` or `LB`, then bar, then rest in seconds or `m:ss`, `Q` anywhere; `KG` alone means a 20 bar). `openDay(i)` sets `day = i % days.length`, `ex` (that day's lines copied, each with `l: []`), `cur = 0` and `mode = PICK` (`FREE` when `plan` is empty).

- [ ] **Step 1:** Write failing tests:

```js
test('reads days in order', () => {
  const w = load(['A SQUAT 5x5 225', 'B ROW 3x8', 'A BENCH 5x5 185']);
  assert.deepEqual([...w.ctx.days], ['A', 'B']);
  assert.deepEqual([...w.ctx.ex].map((e) => e.n), ['SQUAT', 'BENCH']);
});
test('settings line', () => {
  const cfg = (l) => ({ ...load([l]).ctx.cfg });
  assert.deepEqual(cfg('=KG'), { kg: 1, bar: 20, rest: 90, quiet: 0 });
  assert.deepEqual(cfg('=lb 35 2:00 q'), { kg: 0, bar: 35, rest: 120, quiet: 1 });
  assert.deepEqual(cfg('=???'), { kg: 0, bar: 45, rest: 90, quiet: 0 });
});
test("other people's databank lines are ignored", () => {
  const w = load(['2020-03-01 sober', '08:00 -4 22:00 water', 'Locker 42-17-5', 'WiFi: hunter2', '% 260101 261231 year', 'AGE 1990-05-01 dwm', '12-25 09:00 xmas', '', 'MO 07:30 gym', '????']);
  assert.equal(w.ctx.plan.length, 0); assert.equal(w.ctx.mode, w.ctx.FREE);
});
```

- [ ] **Step 2:** Run `node --test test/swolee-plan.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement; `enter()` calls `readPlan()` and `openDay(0)`. An entry that is `undefined` counts as empty. Run again. Expected: PASS.
- [ ] **Step 4:** Commit `swolee: read the plan and settings from the databank`.

### Task 3: Picking an exercise

**Files:** Modify: `swolee.js`. Test: `test/swolee-pick.test.js`

**Interfaces:** Produces
- `lcdName(n) -> string[6]`: `B D N R` in lower case, the rest upper; 4 and 5 letters start at cell 1, others right-align (`' SQUAT'`, `' dIPS '`, `'   rOW'`)
- `lift(w, reps)` → `'225  5'`, `'     8'` for bodyweight, weight floored; `mss(s)` → `' 130  '`; `sec()` = `Math.round(new Date().getTime() / 1000)`
- `flash(main, dayText, colon)`: stays until the second `clock_second()` after it (1–2 s) or `exit()`; any button release ends it and still acts, except the release of a hold, which does nothing at all
- `nextEx(i) -> index`: the next exercise of the day after `i`, wrapping, that still has sets to do; `i` itself if there's no other. L on PICK uses it, so PICK never shows a finished exercise
- `draw()`; `button(b, e)`, `a_long()`, `l_long()` with a `longFired` bitmask as in `fastzone.js`

- [ ] **Step 1:** Write failing tests:

```js
const TWO = ['A SQUAT 5x5 225', 'A DIPS 3x8', 'B ROW 3x8'];
test('pick shows name and place; L steps and wraps', () => {
  const w = load(TWO.slice(0, 2));
  assert.equal(w.main(), ' SQUAT'); assert.equal(w.day(), ' 1');
  w.tap('L'); assert.equal(w.main(), ' dIPS '); assert.equal(w.day(), ' 2');
  w.tap('L'); assert.equal(w.main(), ' SQUAT');
});
test('hold A moves to the next day and shows its letter', () => {
  const w = load(TWO); w.advance(2000);
  w.hold('A', 1100); assert.equal(w.main(), '   dAY'); assert.equal(w.day(), ' b');
  w.advance(2000); assert.equal(w.main(), '   rOW'); assert.equal(w.ctx.mode, w.ctx.PICK);
});
test('one day: hold A does nothing', () => { const w = load(TWO.slice(0, 2)); w.hold('A', 1100); assert.equal(w.main(), ' SQUAT'); });
test('formats', () => {
  const { ctx } = load([]);
  assert.equal(ctx.lift(225, 5), '225  5'); assert.equal(ctx.lift(97.5, 12), ' 97 12'); assert.equal(ctx.lift(0, 8), '     8');
  assert.equal(ctx.mss(90), ' 130  '); assert.equal(ctx.mss(615), '1015  ');
});
```

- [ ] **Step 2:** Run `node --test test/swolee-pick.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. With more than one day, `openDay()` flashes the day it opened. PM is lit whenever the weight on screen has a half. Run again. Expected: PASS.
- [ ] **Step 4:** Commit `swolee: pick screen and formatting`.

### Task 4: Straight sets, rest and beeps

**Files:** Modify: `swolee.js`. Test: `test/swolee-sets.test.js`

**Interfaces:** Produces `reps` (the count on the READY screen), `endAt` (whole seconds), `lastEx` (index of the exercise logged last), and
- `startEx()`, `ready(t)`, `logSet(n)`, `afterSet(t)`, `phaseEnd()` (ends the current REST or WORK at `endAt`)
- `cue(left)`: sounds each second at most once per phase, because the watch's 1 s tick isn't lined up with its clock and can read the same second twice
- `finish()`: with sets logged, `mode = REVIEW` and flash ` donE ` (until Task 8, REVIEW just keeps drawing ` donE `); with none, `openDay(day)`
- During REST, `cur` is already the exercise that comes next
- `step(n, line, i) -> n`: the count after one L press on set `i`: one fewer, below 0 goes to plan + 10; on a max-rep line's last set one more, past plan + 10 goes to 0

- [ ] **Step 1:** Write failing tests:

```js
const PLAN = ['SQUAT 2x5 225 3:00', 'BENCH 1x5 97.5'];
test('log, rest, next set', () => {
  const w = load(PLAN); w.tap('A');
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 1'); assert.equal(w.lap, false);
  w.tap('A');
  assert.equal(w.main(), ' 300  '); assert.equal(w.day(), ' 2'); assert.equal(w.lap, true); assert.equal(w.colon, true);
  w.advance(1000); assert.equal(w.main(), ' 259  ');
  w.advance(179000);
  assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  assert.deepEqual(w.beeps.map((b) => b.kind), ['short', 'short', 'short', 'beep']);
});
test('L takes reps off and wraps', () => {
  const w = load(PLAN); w.tap('A');
  for (const want of ['225  4', '225  3', '225  2', '225  1', '225  0', '225 15', '225 14']) { w.tap('L'); assert.equal(w.main(), want); }
});
test('max-rep last set counts up', () => {
  const w = load(['CURL 1x12+ 30']); w.tap('A'); w.tap('L'); assert.equal(w.main(), ' 30 13');
  for (let i = 0; i < 10; i++) w.tap('L');
  assert.equal(w.main(), ' 30  0');
});
test('a second press right after logging keeps the rest', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.advance(1000); w.tap('A'); assert.equal(w.ctx.mode, w.ctx.REST);
  w.advance(1000); w.tap('A'); assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2');
});
test('L in a rest fixes the set just logged', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.tap('L');
  assert.equal(w.main(), '225  4'); assert.deepEqual([...w.ctx.ex[0].l[0]], [4, 225]);
  w.advance(2000); assert.equal(w.main(), ' 258  ');
});
test('each set starts at its own planned reps', () => {
  const w = load(['DIPS 8,7,6 9s']); w.tap('A'); w.tap('A'); w.advance(9000); assert.equal(w.main(), '     7');
  w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); w.advance(3000); w.tap('A'); assert.equal(w.main(), '     6');
});
test('a second read twice beeps once', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.ctx.cue(3); w.ctx.cue(3); assert.equal(w.beeps.length, 1);
});
test('next exercise after the last rest, then done', () => {
  const w = load(PLAN); w.tap('A'); w.tap('A'); w.advance(180000); w.tap('A'); w.advance(180000);
  assert.equal(w.main(), ' bEnCH'); w.tap('A'); assert.equal(w.main(), ' 97  5'); assert.equal(w.pm, true);
  w.tap('A'); assert.equal(w.main(), ' donE ');
});
```

- [ ] **Step 2:** Run `node --test test/swolee-sets.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. `clock_second()` while resting: `cue(endAt - sec())` (3, 2, 1 → `beepShort`; 0 or less → `beep`), then `phaseEnd()` if due, then `draw()`. A ends a rest early without a beep. **A does nothing for 2 s after any set is logged**, on every screen. A rest of 0 goes straight on. After a rest, an exercise with nothing logged shows PICK, otherwise READY. Run again. Expected: PASS.
- [ ] **Step 4:** Commit `swolee: straight sets with rests, beeps and fixes`.

### Task 5: Supersets and sets on the clock

**Files:** Modify: `swolee.js`. Test: `test/swolee-groups.test.js`

**Interfaces:** Produces `groupOf(i) -> [first, last]` (a line plus the `s: 1` lines after it) and `clock0` (when the current round was due to start, whole seconds: set by `startEx()`, then moved on by `g` at the end of each round, so leaving an exercise and coming back starts its clock afresh). Changes `startEx()` to begin at the group's exercise with the fewest logged sets among those with sets left, and `afterSet(t)` as below.

`afterSet(t)`: if a later exercise in the group still owes a set in this round, go to it with no rest. Otherwise rest by the group's **last** line, then go to the first exercise in the group with sets left, or `nextEx()`, or `finish()` with no rest when every exercise is done. A round is done when the set just logged was its last, so rounds done = that exercise's logged sets. For a clock line `clock0 += g` and the rest ends at `clock0`; if that has passed, the next set is ready at once.

- [ ] **Step 1:** Write failing tests:

```js
const tapA = (w) => { w.advance(2000); w.tap('A'); };
test('superset alternates, resting after the last', () => {
  const w = load(['CURL 2x10 30 1:00', '&DIPS 2x8 0:45', 'ROW 1x8']);
  w.tap('A'); assert.equal(w.main(), ' 30 10');
  tapA(w); assert.equal(w.main(), '     8'); assert.equal(w.day(), ' 1');
  tapA(w); assert.equal(w.main(), ' 045  '); assert.equal(w.day(), ' 2');
  w.advance(45000); assert.equal(w.main(), ' 30 10'); assert.equal(w.day(), ' 2');
  tapA(w); tapA(w); w.advance(45000); assert.equal(w.main(), '   rOW');
});
test('uneven superset finishes the longer one', () => {
  const w = load(['CURL 2x10 30 9s', '&DIPS 1x8 9s']);
  w.tap('A'); tapA(w); tapA(w); w.advance(9000); assert.equal(w.main(), ' 30 10'); tapA(w); assert.equal(w.main(), ' donE ');
});
test('a watch clock set back does not lock A', () => {
  const w = load(['SQUAT 2x5 225']); w.tap('A'); w.tap('A'); w.ctx.loggedAt += 3600000; w.tap('A'); assert.equal(w.main(), '225  5');
});
test('sets on the clock keep their starts, early or late', () => {
  const w = load(['DIPS 8,7,6,5 @2:15']); w.tap('A');
  w.advance(30000); w.tap('A'); assert.equal(w.main(), ' 145  ');
  w.advance(105000); assert.equal(w.main(), '     7');
  w.advance(200000); w.tap('A'); assert.equal(w.main(), '     6');
  w.advance(10000); w.tap('A'); assert.equal(w.main(), ' 100  ');
});
```

- [ ] **Step 2:** Run `node --test test/swolee-groups.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: supersets and sets on the clock`.

### Task 6: Timed work

**Files:** Modify: `swolee.js`. Test: `test/swolee-timed.test.js`

**Interfaces:** Produces `startWork(t)` and `rolling` (1 once A has started a timed set, 0 again in `startEx()`; `ready(t)` on a timed line calls `startWork(t)` when it's 1). READY for a timed line shows its time with the colon. A starts it; after that the group's rests and sets roll on by themselves. A during WORK logs the seconds done so far. L does nothing on a timed set. `finish()` stores `last = { d: day letter, x: ex }`; `last` is `null` before the first.

- [ ] **Step 1:** Write failing tests:

```js
test('timed sets run by themselves', () => {
  const w = load(['TABATA 2x20s 10s']); w.tap('A');
  assert.equal(w.main(), ' 020  '); assert.equal(w.colon, true); w.tap('L'); assert.equal(w.main(), ' 020  ');
  w.tap('A'); w.advance(20000); assert.equal(w.main(), ' 010  '); assert.equal(w.lap, true);
  w.advance(10000); assert.equal(w.main(), ' 020  '); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  w.advance(20000); assert.equal(w.main(), ' donE '); assert.equal(w.beeps.length, 12);
  assert.deepEqual([...w.ctx.last.x[0].l].map((s) => [...s]), [[20, 0], [20, 0]]);
});
test('coming back to a clocked exercise starts its clock afresh', () => {
  const w = load(['DIPS 8,7,6 @1:00', 'ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(60000);
  w.ctx.mode = w.ctx.PICK; w.tap('A'); w.advance(2000); w.tap('A'); assert.equal(w.main(), ' 058  ');
});
test('A stops a hold early and logs it', () => {
  const w = load(['PLANK 1x60s']); w.tap('A'); w.tap('A'); w.advance(12000); w.tap('A');
  assert.deepEqual([...w.ctx.last.x[0].l[0]], [12, 0]);
});
```

- [ ] **Step 2:** Run `node --test test/swolee-timed.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: timed work that rolls on`.

### Task 7: Leaving the face

**Files:** Modify: `swolee.js`. Test: `test/swolee-offscreen.test.js`

**Interfaces:** Produces `catchUp() -> 1 | 0`, which runs `phaseEnd()` while a REST or WORK is due (each phase starts when the last one ended, not now), and `syncSubs()`, which holds `Ollee.subscribe(E_CLOCK_MINUTE)` only during REST or WORK. `clock_minute()` off screen beeps once if `catchUp()` did anything. `enter()` rereads the databank only in PICK or FREE with no set logged, keeping the chosen `day`; then it catches up without a beep.

- [ ] **Step 1:** Write failing tests:

```js
const MIN = 1 << 8;
test('a rest that ends off screen beeps once, at the minute', () => {
  const w = load(['SQUAT 2x5 225 3:00']); assert.equal(w.subscribed(MIN), false);
  w.tap('A'); w.tap('A'); assert.equal(w.subscribed(MIN), true);
  w.setActive(false); w.advance(200000); assert.equal(w.beeps.length, 0);
  w.minute(); w.minute(); assert.equal(w.beeps.length, 1); assert.equal(w.subscribed(MIN), false);
  w.setActive(true); assert.equal(w.main(), '225  5'); assert.equal(w.day(), ' 2');
});
test('a timed run keeps its place off screen', () => {
  const w = load(['TABATA 8x20s 10s']); w.tap('A'); w.tap('A');
  w.setActive(false); w.advance(65000); w.setActive(true); assert.equal(w.main(), ' 015  '); assert.equal(w.day(), ' 3');
  w.setActive(false); w.advance(165000); w.setActive(true); assert.equal(w.main(), ' donE '); assert.equal(w.ctx.last.x[0].l.length, 8);
});
test('an edit mid-workout waits', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.databank[0] = 'ROW 3x8';
  w.setActive(false); w.setActive(true); assert.equal(w.ctx.ex[0].n, 'SQUAT');
});
test('an edit before the first set shows on return', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.databank[0] = 'ROW 3x8'; w.setActive(false); w.setActive(true); assert.equal(w.main(), '   rOW');
});
test('a reboot starts over from the databank', () => {
  const w = load(['SQUAT 2x5 225 3:00']); w.tap('A'); w.tap('A'); w.reboot(); assert.equal(w.main(), ' SQUAT'); assert.equal(w.ctx.ex[0].l.length, 0);
});
```

- [ ] **Step 2:** Run `node --test test/swolee-offscreen.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. `exit()` clears `longFired`. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: keeps its place off screen`.

### Task 8: Menu, finishing and the review

**Files:** Modify: `swolee.js`. Test: `test/swolee-menu.test.js`, `test/swolee-review.test.js`

**Interfaces:** Produces `menu` (-1 closed, 0 up, 1 down, 2 next, 3 finish), an overlay: rests keep running under it. `page` indexes the review. Weight steps are 5, or 2.5 with `cfg.kg`, on `ex[cur].w`, held within 0–999.

- Menu screens: day ` U` or ` d` with the weight right-aligned (`   225`); ` nEHt `; ` End  `. It opens from READY, REST and WORK, and from PICK once a set is logged in this workout. `finish()` closes it.
- Review pages, per exercise with logged sets: its name (day digits = its place), each set (day digits = set number), then ` nE` + next weight in 3 cells if `p` > 0 and every planned set reached its reps. A, or L past the last page, leaves: `readPlan()`, then the day after `last.d` (the first day if that letter is gone). Hold L on PICK with nothing logged opens the review of `last`, or flashes `no LOG`.
- Hold A on PICK changes the day only while nothing is logged: a new day would throw the sets away.

- [ ] **Step 1:** Write failing tests. `menu.test.js`:

```js
const P = ['SQUAT 3x5 225 3:00', 'BENCH 1x5 185'];
const open = () => { const w = load(P); w.tap('A'); w.hold('L', 1600); return w; };
test('weight up and down, wrap, close; nothing is logged', () => {
  const w = open(); assert.equal(w.main(), '   225'); assert.equal(w.day(), ' U');
  w.tap('A'); assert.equal(w.main(), '   230'); w.tap('L'); assert.equal(w.day(), ' d'); w.tap('A'); assert.equal(w.main(), '   225');
  w.tap('L'); assert.equal(w.main(), ' nEHt '); w.tap('L'); assert.equal(w.main(), ' End  '); w.tap('L'); assert.equal(w.day(), ' U');
  w.hold('L', 1600); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('kilograms step by 2.5, and weight stops at 0', () => {
  const w = load(['=KG', 'PRESS 1x5 2.5']); w.tap('A'); w.hold('L', 1600); w.tap('A'); assert.equal(w.ctx.ex[0].w, 5);
  w.tap('L'); w.tap('A'); w.tap('A'); w.tap('A'); assert.equal(w.ctx.ex[0].w, 0);
});
test('next exercise', () => { const w = open(); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' bEnCH'); });
test('finishing with nothing logged keeps no workout', () => {
  const w = open(); w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' SQUAT'); assert.equal(w.ctx.last, null);
});
```

`review.test.js`:

```js
const run = (line, miss) => { const w = load([line]); w.tap('A'); w.tap('A'); w.advance(9000); if (miss) w.tap('L'); w.tap('A'); w.advance(2000); return w; };
const pages = (w) => { const out = []; while (w.ctx.mode === w.ctx.REVIEW) { out.push(w.main() + '|' + w.day()); w.tap('L'); } return out; };
test('pages through sets, then the earned weight', () => {
  const w = run('SQUAT 2x5 225 9s +5');
  assert.deepEqual(pages(w), [' SQUAT| 1', '225  5| 1', '225  5| 2', ' nE230|  ']);
  assert.equal(w.ctx.mode, w.ctx.PICK); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('a missed rep earns nothing', () => assert.deepEqual(pages(run('SQUAT 2x5 225 9s +5', 1)), [' SQUAT| 1', '225  5| 1', '225  4| 2']));
test('finishing early still reviews what was done', () => {
  const w = load(['SQUAT 3x5 225 9s +5']); w.tap('A'); w.tap('A'); w.advance(9000);
  w.hold('L', 1600); w.tap('L'); w.tap('L'); w.tap('L'); w.tap('A'); assert.equal(w.main(), ' donE '); w.advance(2000);
  assert.deepEqual(pages(w), [' SQUAT| 1', '225  5| 1']);
});
test('then the next day; hold L brings the review back', () => {
  const w = load(['A SQUAT 1x5 225', 'B ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(2000); w.tap('A');
  assert.equal(w.ctx.ex[0].n, 'ROW'); w.advance(2000); w.hold('L', 1600); assert.equal(w.main(), ' SQUAT');
});
test('hold L between exercises opens the menu, not the old review', () => {
  const w = load(['SQUAT 1x5 225 9s', 'ROW 1x8']); w.tap('A'); w.tap('A'); w.advance(9000); assert.equal(w.main(), '   rOW');
  w.hold('L', 1600); assert.equal(w.day(), ' U'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('hold A between exercises keeps the logged sets', () => {
  const w = load(['A SQUAT 1x5 225 9s', 'A ROW 1x8', 'B DIPS 1x8']); w.tap('A'); w.tap('A'); w.advance(9000);
  w.hold('A', 1100); assert.equal(w.main(), '   rOW'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('no workout yet', () => { const w = load(['ROW 1x8']); w.hold('L', 1600); assert.equal(w.main(), 'no LOG'); });
```

- [ ] **Step 2:** Run both files. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: menu, finishing and review`.

### Task 9: Plates

**Files:** Modify: `swolee.js`. Test: `test/swolee-plates.test.js`

**Interfaces:** Produces `plates(w) -> [[plate, perSide], ...]`, heaviest first, from `cfg.bar`, setting `plateOff` to 1 when the weight can't be made exactly; and `plate` (-1 closed, else the page), an overlay opened by hold A in READY and REST when the weight is above 0. A or L steps, and past the last page closes it. `phaseEnd()`, `finish()` and opening the menu close it too, so the set screen is back when a rest ends.

Main is the plate right-aligned, 2.5 as `     2` with PM lit and 1.25 as `  1 25`; the day digits are how many per side; LAP is lit when `plateOff`. A weight at or under the bar flashes `   bAr`.

- [ ] **Step 1:** Write failing tests:

```js
const at = (...lines) => { const w = load(lines); w.tap('A'); w.hold('A', 1100); return w; };
test('225 is two 45s a side, and nothing is logged', () => {
  const w = at('SQUAT 1x5 225'); assert.equal(w.main(), '    45'); assert.equal(w.day(), ' 2'); assert.equal(w.lap, false);
  w.tap('A'); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 0);
});
test('sums', () => {
  const sum = (w, ...set) => JSON.stringify(load([...set, 'ROW 1x5']).ctx.plates(w));
  assert.equal(sum(185), '[[45,1],[25,1]]'); assert.equal(sum(50), '[[2.5,1]]'); assert.equal(sum(102.5, '=KG'), '[[25,1],[15,1],[1.25,1]]');
});
test('a weight the plates cannot make lights LAP', () => { const w = at('PRESS 1x5 97.5'); assert.equal(w.main(), '    25'); assert.equal(w.lap, true); });
test('small plates', () => {
  let w = at('PRESS 1x5 50'); assert.equal(w.main(), '     2'); assert.equal(w.pm, true);
  w = at('=KG', 'PRESS 1x5 22.5'); assert.equal(w.main(), '  1 25'); assert.equal(w.pm, false);
});
test('plates in a rest close when it ends', () => {
  const w = load(['SQUAT 2x5 225 9s']); w.tap('A'); w.tap('A'); w.hold('A', 1100); assert.equal(w.main(), '    45');
  w.advance(9000); assert.equal(w.main(), '225  5'); assert.equal(w.ctx.ex[0].l.length, 1);
});
test('just the bar, and bodyweight', () => {
  assert.equal(at('PRESS 1x5 45').main(), '   bAr'); assert.equal(at('DIPS 1x8').main(), '     8');
});
```

- [ ] **Step 2:** Run `node --test test/swolee-plates.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: plates per side`.

### Task 10: Free lifting and the quiet setting

**Files:** Modify: `swolee.js`. Test: `test/swolee-free.test.js`

**Interfaces:** Produces `count` (free sets) and `freeRest` (seconds; 0 means `cfg.rest`). With no plan, `openDay()` puts one stand-in line in `ex` (no sets, weight 0, timed), so no screen or button ever reads a missing exercise. In FREE, A counts a set and starts a normal REST that returns to FREE; L picks the next longer of 30, 60, 90, 120, 180, 300 (then 30 again) and flashes it; hold L zeroes the count. With `cfg.quiet`, `cue()` turns the light on for 200 ms instead of beeping, off-screen alerts are silent, and `exit()` turns the light off.

- [ ] **Step 1:** Write failing tests:

```js
test('free lifting counts sets and rests', () => {
  const w = load([]); assert.equal(w.main(), ' FrEE '); assert.equal(w.day(), ' 0');
  w.tap('A'); assert.equal(w.main(), ' 130  '); assert.equal(w.day(), ' 1'); assert.equal(w.lap, true);
  w.advance(90000); assert.equal(w.main(), ' FrEE '); assert.equal(w.day(), ' 1'); assert.equal(w.beeps.length, 4);
  w.tap('L'); assert.equal(w.main(), ' 200  '); assert.equal(w.colon, true);
  w.tap('A'); assert.equal(w.main(), ' 200  '); assert.equal(w.day(), ' 2');
  w.advance(120000); w.hold('L', 1600); assert.equal(w.day(), ' 0');
});
test('every button is safe in a free-lifting rest', () => {
  const w = load([]); w.tap('A'); w.advance(3000);
  w.tap('L'); w.hold('A', 1100); w.hold('L', 1600); assert.equal(w.ctx.mode, w.ctx.REST); assert.equal(w.day(), ' 0');
  w.tap('A'); assert.equal(w.main(), ' FrEE ');
});
test('a line added later is picked up, and the count survives leaving', () => {
  const w = load([]); w.tap('A'); w.advance(90000); w.setActive(false); w.setActive(true); assert.equal(w.day(), ' 1');
  w.databank[0] = 'ROW 3x8'; w.setActive(false); w.setActive(true); assert.equal(w.main(), '   rOW');
});
test('rest length wraps', () => {
  const w = load(['=LB 45 180']); w.tap('L'); assert.equal(w.main(), ' 500  '); w.tap('L'); assert.equal(w.main(), ' 030  ');
});
test('quiet flashes the light', () => {
  const w = load(['=LB 45 90 Q', 'SQUAT 2x5 225 9s']); w.tap('A'); w.tap('A');
  w.advance(6000); assert.equal(w.led, true); w.advance(200); assert.equal(w.led, false);
  w.advance(2800); w.setActive(false); assert.equal(w.led, false); assert.equal(w.beeps.length, 0);
});
```

- [ ] **Step 2:** Run `node --test test/swolee-free.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `node --test`. Expected: all pass.
- [ ] **Step 4:** Commit `swolee: free lifting and quiet cues`.

### Task 11: The build, the words and a monkey

**Files:** Create: `test/swolee-min.test.js`, `test/swolee-words.test.js`, `test/swolee-monkey.test.js`, `swolee.min.js` (built)

- [ ] **Step 1:** `swolee-words.test.js`: `damage()` is empty for `' bEnCH'`, `' dIPS '`, `' nEHt '`, `' End  '`, `'   bAr'`, `'   dAY'`, `' nE230'`, `' donE '`, `' FrEE '`, `'no LOG'`, `'  1 25'`.
- [ ] **Step 2:** `swolee-min.test.js`: load `swolee.min.js` with `['SQUAT 2x5 225 9s']`, tap A twice, advance 9 s, expect `'225  5'`, day `' 2'` and 4 beeps (this fails if a hook was renamed); and the file is at most **6900** bytes.
- [ ] **Step 3:** `swolee-monkey.test.js`: a seeded generator (no `Math.random`) runs 60 sessions of 100 random actions: tap or hold A or L, advance 0–40 s, leave and return, a minute tick, change a databank entry. Entries are drawn from `swolee-lines.json` plus random 0–20 character strings. Assert nothing throws, `main()` is always 6 characters, `day()` 2, and no exercise ever logs more sets than planned. The whole file must run in under 20 s.
- [ ] **Step 4:** Run `node build.js && node --test`. Expected: all pass, `swolee.min.js: N bytes` with N ≤ 6900. If a test finds a bug, fix `swolee.js` with a named test for that case. If only the size fails, stop and report N: what to cut is the controller's call, in the spec's order.
- [ ] **Step 5:** Commit `swolee: build, word check and monkey test`.

### Task 12: Guide, real workouts, the post (controller, with Ken)

- [ ] **Step 1:** Read the whole of `swolee.js` as a reviewer: spec, comments, dead code. Run every screen in the hosted emulator build and look at it.
- [ ] **Step 2:** Write `swolee.md` in the style of `fastzone.md` (what to type, screens, buttons, beeps, what a reboot loses, what's tested on a watch) and a README row. Every claim about the watch must have been seen on Ken's.
- [ ] **Step 3:** Merge `swolee` to `main` and push, outside the push window's blocked hours. Check that `?face=swolee` opens on the hosted emulator.
- [ ] **Step 4:** Ken loads `swolee.min.js` and does three real workouts, one switching faces mid-rest. Fix what they turn up.
- [ ] **Step 5:** Draft the `forge-apps` post: title, Fitness tag, screenshot first, what it does, every button, the `.min.js` attached. Ken posts it.
