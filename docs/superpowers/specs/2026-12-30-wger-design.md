# Swolee — design

A lifting app for the Ollee Watch: one published Forge face, plus a web app. "Swolee" is a working title.

## Intent

Ken wants to make the best workout app on the Ollee, feature-rich and aimed at gym bros. RepLadder is built
around ladders, which he likes but doesn't want to force on anyone; here a ladder is one kind of program.
It should be more marketable than RepLadder and visible as one entry in the Ollee Discord's `forge-apps`
forum, then in the Forge App Store.

What the research on 2026-12-30 found:

- `forge-apps` had 43 posts, no workout face, and nothing under its Fitness tag.
- The real rival is the watch's own interval timer (10 presets). Complaints: changing the time means
  editing every interval, and its 10 s beep is too long for 20–30 s intervals. One member wants to set an
  interval length and a repeat count; another times about 25 one-minute rests per gym session.
- Another member said in October that they plan a workout timer face. Being early matters.

## Goals

- Install one face, type a line or two in the Ollee app, and lift. No account and no web app needed.
- At the rack: see the exercise, set, weight and reps, log a set with one press, and hear when rest is over.
- With the web app: write any program, have weights go up by rule, and keep history, records and charts.
- Cover straight sets, max-rep sets, supersets, timed intervals, sets on the clock and ladders. Ken's own routine (five sets starting
  at 0:00, 2:15, 4:30, 6:45 and 9:00) must fit in one line.

## Non-goals

- No Android app, unless browser Bluetooth fails its hardware check (phase 0). Then we decide again.
- No accounts, server or social features. Nothing leaves the browser unless you export it.
- No exercise videos, rep detection or heart rate.
- RepLadder stays as it is. Swolee doesn't replace its scored ladder.

## Anti-goals (a failure even if it works)

- Needing the web app before the first set.
- Losing a logged workout without warning.
- Long or repeated beeping in a gym.
- A post or guide that promises something we haven't seen work on a real watch.

## Constraints

- One script, **8158 bytes** minified. `repladder.min.js` is already 7356.
- **No storage.** Variables survive leaving the face but not a reboot or re-upload. The databank (10 entries
  of 20 characters, set in the Ollee app) is readable, never writable, from a face.
- LCD: 6 main digits, a colon, 2 day digits (the first only shows 1–3), and LAP / PM / 24H lights. No decimal
  point. Main cells 0 and 2 distort some characters; `test/lcd-helpers.js` checks for that.
- Seconds only tick while the face is on screen (`E_CLOCK_SECOND`). Off screen it wakes once a minute, so an
  off-screen rest alert can be up to 59 s late.
- Bluetooth: a phone write is at most 20 bytes, and `Ollee.send` at most 256. The watch talks to one device at a
  time, so the Ollee app must be disconnected during a sync.
- Web Bluetooth works in Chrome on Android and not in Safari on iPhone. There is one report of it failing in
  Vanadium.
- Store review: clock events rather than timers, every feature reachable with A and L, no uncaught errors, one name
  (up to 20 ASCII characters), and a description that matches what the face does.
- Pushes: not 9 AM–5 PM MT, Mon–Fri. Both repos push straight to `main` once tests pass; no PRs.

**Checked without a watch (2026-12-30):** `swolee.min.js` replayed in Espruino 2v29 (Linux build) gave the same draws and beeps as the Node harness
over 400 random sessions. Memory there: about 1130 variable blocks with a ten-line databank and a workout logged, against about 645 for RepLadder.

**Not yet known** (phase 0 finds out): whether the databank survives a reboot, whether Chrome can reach the Forge
Bluetooth service on current firmware, and how much memory a face gets. The databank and Bluetooth docs are
Ollee's; faces using both are posted in `forge-apps`, but we haven't run either on our watch. Ken's own October
note in `multitimer.md` says the firmware didn't expose the Forge service then.

## Approaches

| | How workouts reach the watch | Trade-off |
| --- | --- | --- |
| **Databank** | One line per exercise, typed in the Ollee app | iPhone and Android, nothing extra; 10 short lines, results stay on the watch |
| **Bluetooth from the web app** | The page sends the workout and collects results | Full loop; needs a browser with Web Bluetooth |
| **Built per person** | The web app bakes a program into a face file | Both phones; reload on every change, and no single face to list |

Ken picked **databank and Bluetooth together in one published face** (2026-12-30), because it needs a single
`forge-apps` entry. The databank is the way in for everyone, and the web app adds programs and history.

## The workout line

The databank and the web app use the same line, so the face has one parser:

`[day] NAME PLAN [weight] [rest] [+step]`

| Part | Form | Meaning |
| --- | --- | --- |
| day | one letter, `A`–`G` | Splits lines into days; without it, all lines are one day |
| NAME | up to 6 letters show | A leading `&` makes a superset with the line above |
| PLAN | `5x5` | sets × reps |
| | `3x12+` | the last set is max reps |
| | `8,7,6,5,4` | reps per set (a ladder) |
| | `17-13` | the same, one rep fewer (or more) each set: 17, 16, 15, 14, 13; up to 10 sets |
| | `8x20s` | timed work; rests roll on by themselves |
| weight | `225`, `97.5` (or `97,5`) | left out = bodyweight. Unit comes from the settings line |
| rest | `1:30`, `10s` | left out = the default rest |
| | `@2:15` | instead of a rest: a set starts every 2:15 on the clock (EMOM style) |
| +step | `+5`, `+2.5` | next time's increase if every rep was made |

- Longest useful cases that fit 20 characters: `A SQUAT 5x5 225 3:00`, `A CURL 3x12+ 30 1:00`, `TABATA 8x20s 10s`,
  `DIPS 8,7,6,5,4 @2:15`, `SQUAT 17-13 @2:15`. The web app's lines have no 20-character limit.
- **Settings line** (optional): `=KG 20 90` is kilograms, a 20 kg bar and a 90 s default rest. Without it: pounds, 45, 90 s.
- Case doesn't matter, extra words in a name are dropped (`BENCH PRESS 5x5`), and a unit on a weight is fine (`225lb`). A line without a valid PLAN is **ignored**, because people keep other things in the databank.
- The face reads the databank each time the pick screen opens; a workout in progress keeps the lines it started with.
- A plan sent over Bluetooth is used until a reboot or until you clear it on the watch; then it's the databank again.

## The face

### Screens

Strings marked ✓ were drawn with the emulator's character table and show no distorted cells.

| Screen | Main | Day digits | Lights |
| --- | --- | --- | --- |
| Pick an exercise | its name, ` bEnCH` ✓ | place in the day | |
| Set ready | weight and reps, `225  5` ✓ | set number | PM = add half (97.5) |
| Set ready, bodyweight | reps, `     8` ✓ | set number | |
| Timed work | countdown, `0:20` | set number | colon |
| Rest | countdown, `1:30` ✓ | next set | colon, LAP on |
| New record | ` Pr235` ✓, briefly | set number | |
| Finished | ` donE ` ✓, then the review | | |
| No valid lines | ` FrEE ` | sets done | |

### Flow

- The face opens on the day after the last one finished, or the first day after a reboot.
- After an exercise's last set comes its rest, then the next exercise's name; **A** starts it. After the last one, the workout finishes itself.
- **Sets on the clock:** the countdown runs to the next start whenever you log. If that start has already passed, the next set is
  ready at once and later starts don't move.

### Buttons

M stays the watch's. Buttons act on release, so a hold never also logs a set.

| Button | Pick | Set ready | Rest |
| --- | --- | --- | --- |
| **A** | start this exercise | log the set as shown, start the rest | end the rest now |
| **L** | next exercise | one rep fewer; one **more** on a max-rep set | fix the set just logged, the same way |
| Hold **A** | next day, until a set is logged | plates per side | plates for the next set |
| Hold **L** | review and sync; the menu once a set is logged | menu | menu |

- A does nothing for 2 s after a set is logged, so a double press can't skip the rest.
- Reps wrap: below 0 goes to 10 over the plan (and the other way on a max-rep set), so any count is reachable with L alone.
- **Menu:** weight up, weight down (5 lb or 2.5 kg a step), next exercise, finish. L steps, A does it, hold L closes.
  A weight change applies to this set and the exercise's later ones.
- **Supersets:** after a set, the face goes straight to the partner exercise; the rest comes after the last of the group, using that line's rest.
- **Timed work** starts with A and then runs work and rest by itself to the last set.
- **Plates:** one screen per plate size, heaviest first: the plate on main and how many per side on the day digits.
  Pounds use 45, 35, 25, 10, 5, 2.5; kilograms use 25, 20, 15, 10, 5, 2.5, 1.25. The bar comes from the settings line.
- **Review:** L pages through each exercise's logged sets. A line with a `+step` whose reps were all made also shows the next
  weight, so a databank user knows what to type.
- **Free lifting** (no valid lines): A logs a set and starts the rest, L picks the rest length from 0:30 to 5:00.

### Beeps

- `beepShort` at 3, 2 and 1 s left, and one `beep` at zero. Nothing repeats and there is nothing to silence.
- A rest that ends on another face gives one `beep` at the next minute, which follows the watch's mute.
- The face listens for the minute event off screen only while a rest is running.
- `Q` at the end of the settings line (`=LB 45 90 Q`) flashes the light instead: a face's own beeps ignore the watch's mute while it's on screen.

### Records

A new record is a heavier weight than your best for that exercise, or more reps at your best weight. The best comes from the web
app with the plan, so records need Bluetooth.

### What the watch remembers

- A workout in progress survives switching faces. A reboot loses it; the guide says so plainly.
- The last finished workout stays for the review. From phase 3, at least the last 3 are kept until synced, and the face asks before
  dropping one.

## Sync

Works while the face is on its pick, review or finished screen; there's no Bluetooth listening in the background.

1. You disconnect the Ollee app, open the web app and press **Connect**.
2. The watch says which version it speaks and how many workouts it holds.
3. The page collects the workouts and saves them, **then** tells the watch it may drop them.
4. The page works out the next weights and sends the days of the program, with your bests.

- The watch swaps in a new plan only when all of it has arrived and its checksum matches; otherwise the old one stays.
- Every workout has an id, so sending it twice never logs it twice.
- An older face and a newer page (or the reverse) say so instead of guessing.

## The web app: `/ollee/swolee/` (kenblizzardcaron-11ty)

Built on the shared `/ollee/` pieces (LCD, emulated watch, styles, guide renderer, service worker), so it also works offline.

- **Program editor:** plain text, using the workout line plus the rules below, with errors marked by line and a preview on the
  emulated watch.
- **Rules:** `+5` when every rep is made; `3x8-12` works up the reps, then adds weight; `-10%/3` drops 10% after 3 misses
  in a row; `5x75%` of a training max; `Week 1`, `Week 2`… blocks; `+1r` adds a rep to each set (ladders).
- **Templates:** 5x5, 5/3/1-style, push/pull/legs, upper/lower, full body, a bodyweight ladder on the clock (Ken's routine). Plain descriptive
  names, no other app's branding.
- **Warm-ups:** can be added as ordinary lines before a heavy exercise.
- **Send to watch**, two ways: Bluetooth, or **Copy for databank**, which shows a day's lines and warns about any over 20
  characters or past the tenth.
- **Log by hand** (iPhone, or no sync): the day filled in as planned, with "Done as planned" and per-set fixes.
- **History:** workouts, records, estimated one-rep max (Epley) and weekly volume per exercise, with a text summary for each chart.
- **Your data** stays in that browser. Export a full backup (JSON) or history (CSV), restore a backup, and get a reminder
  when the last backup is over 30 days old.
- Where the browser has no Web Bluetooth, the page says so and leads with **Copy for databank**.

## Phases

Each phase gets its own plan and ships on its own.

| Phase | What | Done when |
| --- | --- | --- |
| **0. Tools and watch checks** | Update the `upstream` submodule. Teach `tools/harness.js` the databank, `clock_second`, `send` and the connect events. Add the missing hook names to `RESERVED`. Run a small probe face on Ken's watch | The unknowns above are answered here, in this file |
| **1. The face** | Everything above except sync, records and keeping several workouts; `swolee.md` guide; hosted emulator link | Tests pass, Ken has lifted with it, the `forge-apps` post is up under Fitness |
| **2. The web app** | Everything except Bluetooth | Tests pass, a program goes from page to databank to log |
| **3. Sync** | Bluetooth both ways, and records | A real workout makes the round trip |
| **4. Store** | Submit when the Forge App Store opens (early 2027) | Approved |

- **Why `RESERVED` first:** `face-build.js` doesn't list `clock_second`, `ble_connect` or `ble_disconnect`, so the minifier
  would rename those hooks and the watch would never call them.
- **Phase 0 checks on the watch:** a typed databank line reads back exactly, and still does after a reboot; Chrome on Android
  finds the watch and gets a reply from the probe face; how many workouts fit in memory. The probe goes in an unused Forge slot.
- **If Bluetooth fails:** phases 1 and 2 ship as designed, and an Android app becomes a separate decision.
- Ken posts to Discord himself; the text is drafted for him.

## Size

Phase 1 must come in at **6900 bytes or less**, leaving about 1250 for sync, records and keeping several workouts. If it doesn't fit, cut in this order:
plates, the rest-length choice in free lifting, the quiet setting, paging through sets in the review (keep next weights). Never cut:
the line parser, logging, rest timer, max-rep sets, supersets, timed work, sets on the clock, the warning before dropping a workout.

## Testing

- **Face:** `node --test` with the harness. Every PLAN form, junk databank lines ignored, day letters, wraps and fixes, supersets,
  timed runs, sets on the clock (logged early and late), rest on and off screen, beep counts, half weights, plate sums in both units, the `lcd-helpers` check on every fixed
  string, reboot falling back to the databank, `swolee.min.js` size, and that every hook name survives the build.
- **Sync:** a fake phone in the harness: dropped, repeated and reordered frames, a bad checksum, a repeated workout, a version mismatch.
- **Shared parser cases:** one file of example lines and expected results, run against both the face and the web app.
- **Web app:** unit tests for the rules and one-rep max; e2e for edit, copy, log, backup and restore; axe with 0 violations; reflow at 320 px.
- **Controller visual check:** every screen on the emulated LCD, both page themes, phone and desktop.
- **On the watch:** at least three real workouts before the post, one of them switching faces mid-rest.

## Calls made while writing (not Ken's words, easy to change)

- The name Swolee. A web search found no fitness app called that; the store's names aren't searchable yet.
- Pounds, a 45 lb bar and a 90 s rest as defaults.
- The button layout, the 3-2-1 beep, and PM as "add half".
- Records only through sync, and next weights shown rather than applied for databank users.
- Warm-ups, deloads and percentages live only in the web app, to save bytes.
- Not in this version: importing history from Liftosaur or other apps. It's the first candidate afterwards.

## Left to the builder

- The byte layout of the sync messages, within the rules above.
- Internal state, how logged sets are packed in memory, and exact LCD spellings not marked ✓.
- The page's layout and storage engine.
