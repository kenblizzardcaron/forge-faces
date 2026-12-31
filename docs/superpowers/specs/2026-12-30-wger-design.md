# wger (unofficial) — design

> **Changed on 2026-12-30, after approval:** wger is required, and nobody types databank lines. The page sends the workout over
> Bluetooth to stock firmware, keeps the owner's other entries where there's room, and logs sets back. The owner's progression
> rule adds reps in total, one set at a time in turn; the earlier "+1 to every set" was a misreading.

A lifting face for the Ollee Watch that works with [wger](https://wger.de), the open-source workout manager: one published
Forge face, plus a small web page that connects the two.

**Unofficial.** It has no connection to the wger project. Ken chose wger as an open platform to build on, and the guide, the
page and the store listing all say so. It doesn't use wger's logo.

## Intent

Ken wants the best workout app on the Ollee, feature-rich and aimed at gym bros, without forcing anyone into ladders. On
2026-12-30 Ken went all in on wger: its name, its programs and its history, instead of our own brand and our own program editor.

What the research on 2026-12-30 found:

- Ollee's `forge-apps` forum had 43 posts, no workout face, and nothing under its Fitness tag. The real rival is the watch's
  own interval timer; people find changing it cumbersome.
- **wger** is free, with nothing to host (wger.de) or self-hosted, and its API is open to any account. Its phone app is on
  Google Play (10,000+ downloads) and F-Droid. It has no official watch app. One outside developer has an unofficial Wear OS app in progress.
- **openGym** has a richer app and a watch protocol, but every lifter needs their own server. **Lyfta** has the biggest audience,
  but its API can't accept a finished workout. Neither is in this design.

## Goals

- Install one face, type a line or two in the Ollee app, and lift. No account needed.
- At the rack: see the exercise, set, weight and reps, log a set with one press, and hear when rest is over.
- With a wger account: today's workout goes to the watch, and the sets you did come back to wger.
- Straight sets, max-rep sets, supersets, timed work, sets on the clock and ladders. Ken's own routine (five sets starting at 0:00,
  2:15, 4:30, 6:45 and 9:00, with one rep added in total, to one set in turn, only after all five are made) must work end to end.

## Non-goals

- No program editor, history or charts of our own. wger has them.
- No Android app, unless browser Bluetooth fails its hardware check. Then we decide again.
- No server of ours. The page talks from your browser straight to wger.
- No body weight, nutrition, heart rate or exercise videos.
- RepLadder stays as it is.

## Anti-goals (a failure even if it works)

- Needing wger before the first set.
- Looking official: anyone who thinks the wger project made this has been misled.
- Losing a logged workout without warning, or logging one twice.
- Changing someone's wger routine without them turning that on.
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

**wger facts, tested 2026-12-30** on a private copy (2.8.0-dev.6, the version wger.de runs). The last one was checked on wger.de itself:

- `routine/{id}/date-sequence-gym/` gives each day's workout set by set: reps, weight, unit, rest and comment, with supersets already interleaved.
- `workoutsession` and `workoutlog` take an id chosen by the sender and refuse the same id again with a 400, so a retry can't log a set twice.
- `workoutlog/?exercise=…&ordering=-weight&limit=1` gives the best weight so far.
- A ladder needs one entry per set, and wger's own progression moves each entry separately: missing a rep on set 3 of 8, 7, 6, 5, 4
  gives 9, 8, 6, 6, 5 next time.
- A `+1` step written to all five entries moves the whole ladder to 9, 8, 7, 6, 5, and wger refuses a second step for the same round.
- A routine can last 120 days at most.
- wger.de's CORS reply lets a page on another site read and write with an API key. No real account was used, so a real write is still to be tried.

**Checked without a watch (2026-12-30):** `wger-unofficial.min.js` replayed in Espruino 2v29 (Linux build) gave the same draws and beeps as the Node harness
over 400 random sessions. Memory there: about 1130 variable blocks with a ten-line databank and a workout logged, against about 645 for RepLadder.

**Not yet known** (phase 0 finds out): whether the databank survives a reboot, whether Chrome can reach the Forge
Bluetooth service on current firmware, and how much memory a face gets. The databank and Bluetooth docs are
Ollee's; faces using both are posted in `forge-apps`, but we haven't run either on our watch. Ken's own October
note in `multitimer.md` says the firmware didn't expose the Forge service then.

## Approaches

| | What it is | Trade-off |
| --- | --- | --- |
| **wger, plus typed lines** (picked) | wger holds programs and history; the databank still works alone | Free for everyone, small page; needs a wger account for the full loop |
| **openGym** | The same, through its watch protocol | Its docs describe reps per set within one exercise, but every lifter needs a server |
| **Our own web app** | Program editor, history and charts by us | Most work, and one more place to keep your data |

Ken picked wger, under wger's name, on 2026-12-30. Ken had already picked **one published face fed by both the databank
and Bluetooth**, because it needs a single `forge-apps` entry. That stands.

## The workout line

The databank and the page use the same line, so the face has one parser:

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
  `DIPS 8,7,6,5,4 @2:15`, `SQUAT 17-13 @2:15`. Lines sent over Bluetooth have no 20-character limit.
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

A new record is a heavier weight than your best for that exercise, or more reps at your best weight. The page
looks up the best in wger and sends it with the plan, so records need Bluetooth.

### What the watch remembers

- A workout in progress survives switching faces. A reboot loses it; the guide says so plainly.
- The last finished workout stays for the review. From phase 3, at least the last 3 are kept until synced, and the face asks before
  dropping one.

## Sync

Works while the face is on its pick, review or finished screen; there's no Bluetooth listening in the background.

1. You disconnect the Ollee app, open the page and press **Connect watch**.
2. The watch says which version it speaks and how many workouts it holds.
3. The page collects the workouts and saves them in the browser, **then** tells the watch it may drop them.
4. The page sends them to wger. With no internet they wait in the browser and go later; the page shows how many are waiting.
5. The page reads the next workout from wger and sends it to the watch, with your bests.

- The watch swaps in a new plan only when all of it has arrived and its checksum matches; otherwise the old one stays.
- Each workout and set gets its wger id once, when the page first saves it, so sending again never logs it twice.
- An older face and a newer page (or the reverse) say so instead of guessing.
- A workout from typed lines has no wger routine. The page asks which wger exercise each name is, remembers it, and logs it as a workout of its own.

## The page: `/ollee/wger-unofficial/` (kenblizzardcaron-11ty)

Built on the shared `/ollee/` pieces (LCD, emulated watch, styles, service worker).

- **Sign in:** you paste an API key from wger's settings. We never ask for a password. The key stays in that browser, **Sign out** erases it,
  and the page says plainly that a key can do anything your account can.
- **Your own server:** the address is a setting; wger.de is the default. It must be HTTPS.
- **Today:** picks the active routine and today's day, shows it as the watch will, and lets you choose another day.
- **To the watch**, two ways: Bluetooth, or **Copy for databank**, which gives lines of up to 20 characters and warns about anything that
  doesn't fit. Copying works on iPhone too.
- **Log as planned:** for people without Bluetooth: today's workout with per-set fixes, sent to wger.
- **Names:** the watch shows 6 letters, so the page suggests a short name for each exercise and you can change it.

| In wger | On the watch |
| --- | --- |
| consecutive entries of one exercise | one line, reps per set (a ladder) |
| a rep range, 8–12 | 8, and L adds a rep |
| unit "Until Failure" or "Max Reps" | a max-rep set |
| unit "Seconds" or "Minutes" | timed work |
| rest | the rest after each set |
| `@2:15` in the entry's comment | a set starts every 2:15 |
| anything else (distance, plates, speed) | left out, and the page says which |

- **Whole-ladder steps** (off by default, per exercise): when every set was made, the page adds a chosen number of reps in total, one set at a time in turn, up to a goal; otherwise it changes nothing.
  It refuses if the exercise already has wger progression rules, so the two never stack.
- **First line of the page and the guide:** unofficial, no connection to wger, chosen as an open platform to build on.

## Phases

Each phase gets its own plan and ships on its own.

| Phase | What | Done when |
| --- | --- | --- |
| **0. Tools and watch checks** | Tools are done. The probe face waits for Ken's Forge access | The unknowns above are answered here, in this file |
| **1. The face** | Built and in the emulator. Three real workouts and the `forge-apps` post wait for Forge access | The post is up under Fitness |
| **2. The page, without Bluetooth** | Sign in, today's workout, copy for databank, log as planned, whole-ladder steps. **Needs no watch, so it's next** | Tests pass, and a workout goes wger → databank lines → emulated watch → wger |
| **3. Bluetooth** | Both ways, records, keeping several workouts | A real workout makes the round trip |
| **4. Store** | Submit when the Forge App Store opens (early 2027) | Approved |

**Before the `forge-apps` post or the store:** Ken asks wger's maintainer whether the name is fine. Ollee's store refuses faces that "copy or
impersonate someone else's work or brand", so a yes in writing is worth having. If it's a no, the name changes and nothing else does.

- **Why `RESERVED` first:** `face-build.js` doesn't list `clock_second`, `ble_connect` or `ble_disconnect`, so the minifier
  would rename those hooks and the watch would never call them.
- **Phase 0 checks on the watch:** a typed databank line reads back exactly, and still does after a reboot; Chrome on Android
  finds the watch and gets a reply from the probe face; how many workouts fit in memory. The probe goes in an unused Forge slot.
- **If Bluetooth fails:** phases 1 and 2 stand as they are, and an Android app becomes a separate decision.
- Ken does the posting to Discord, from drafted text.

## Size

Phase 1 must come in at **6900 bytes or less**, leaving about 1250 for sync, records and keeping several workouts. If it doesn't fit, cut in this order:
plates, the rest-length choice in free lifting, the quiet setting, paging through sets in the review (keep next weights). Never cut:
the line parser, logging, rest timer, max-rep sets, supersets, timed work, sets on the clock, the warning before dropping a workout.

## Testing

- **Face:** `node --test` with the harness. Every PLAN form, junk databank lines ignored, day letters, wraps and fixes, supersets,
  timed runs, sets on the clock (logged early and late), rest on and off screen, beep counts, half weights, plate sums in both units, the `lcd-helpers` check on every fixed
  string, reboot falling back to the databank, `wger-unofficial.min.js` size, and that every hook name survives the build.
- **Sync:** a fake phone in the harness: dropped, repeated and reordered frames, a bad checksum, a repeated workout, a version mismatch.
- **Shared parser cases:** `test/wger-lines.json`, run against both the face and the page.
- **The page:** unit tests for every row of the wger table and the ladder step, against recorded wger replies; one end-to-end run against the
  private copy in `~/wger-test`; failures (bad key, no internet, half a workout sent, server error); axe with 0 violations; reflow at 320 px. Never tested by writing to a real wger.de account.
- **Controller visual check:** every screen on the emulated LCD, both page themes, phone and desktop.
- **On the watch:** at least three real workouts before the post, one of them switching faces mid-rest.

## Calls made while writing (not Ken's words, easy to change)

- The word "unofficial" (Ken asked for the name itself to say it's unauthorized), and leaving wger's logo out unless its maintainer says yes.
- An API key instead of a password.
- Whole-ladder steps written by the page, off by default.
- `@2:15` in an entry's comment as the way to say "on the clock".
- Pounds, a 45 lb bar and a 90 s rest as defaults for typed lines; lines from wger carry their own unit.
- The button layout, the 3-2-1 beep, and PM as "add half".

## Left to the builder

- The byte layout of the sync messages, within the rules above.
- Internal state, how logged sets are packed in memory, and exact LCD spellings not marked ✓.
- The page's layout, and how it stores waiting workouts.
