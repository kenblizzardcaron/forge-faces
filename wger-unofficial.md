# wger (unofficial)

[Source](wger-unofficial.js) · upload [wger-unofficial.min.js](wger-unofficial.min.js) to the watch · [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial) · [All faces](README.md)

A lifting log for your wrist. Type your workout into the watch's databank in the Ollee Watch app, one line per exercise, and the face walks you through it: the weight and reps for each set, the rest with a 3-2-1 countdown, supersets, max-rep sets, timed work, the plates to load, and a review of what you lifted at the end.

**Unofficial.** This face has no connection to the [wger](https://wger.de) project and isn't made or endorsed by it. wger was chosen because it's an open platform that anyone can build on.

**Connecting to wger isn't built yet.** For now the face works by itself, from the lines you type. The plan is to send your wger routine to the watch and your finished sets back to wger.

**Not tested on a watch yet.** So far it has only run in the emulator and in automated tests.

## Type a workout

Each databank entry is one exercise, up to 20 characters:

`[day] NAME PLAN [weight] [rest] [+step]`

| Part | Type | Meaning |
| --- | --- | --- |
| day | `A` to `G` | Splits the lines into workout days. Leave it out and everything is one day |
| name | `BENCH` | The first 6 letters show. `&` in front makes a superset with the line above |
| plan | `5x5` | 5 sets of 5 |
| | `3x12+` | the last set is as many reps as you can |
| | `8,7,6,5,4` | reps for each set |
| | `17-13` | one rep fewer (or more) each set: 17, 16, 15, 14, 13 |
| | `8x20s` | timed sets |
| weight | `225`, `97.5` | leave it out for bodyweight |
| rest | `3:00`, `45s` | leave it out for the default, 1:30 |
| | `@2:15` | start a set every 2:15, however long the set takes |
| step | `+5` | how much to add next time if you made every rep |

The parts after the plan can go in any order, and capitals don't matter. A line without a plan is ignored, so you can keep other notes in the databank.

Some that fit:

```
A SQUAT 5x5 225 3:00
A BENCH 5x5 185 +5
B CURL 3x12+ 30 1:00
B &DIPS 3x10
TABATA 8x20s 10s
DIPS 8,7,6,5,4 @2:15
```

**Settings line (optional):** start one entry with `=`. `=KG 20 90` means kilograms, a 20 kg bar and a 90 s default rest. Add `Q` to flash the light instead of beeping. Without a settings line it's pounds, a 45 lb bar and 90 s.

The face rereads the databank when you open it on an exercise name with nothing logged yet, and when you leave the review. Once you start, the workout keeps the lines it began with.

## Buttons

| Button | Exercise name | Set ready | Rest |
| --- | --- | --- | --- |
| **A** | start it | log the set as shown | end the rest now |
| **L** | next exercise | one rep fewer, or one more on a max-rep set | fix the set you just logged, the same way |
| Hold **A** | next day, until you log a set | plates for each side | plates for the next set |
| Hold **L** | last workout's review, or the menu once you've logged a set | menu | menu |

- **Double presses:** A does nothing for 2 seconds after you log a set, so a second press can't skip your rest.
- **Reps wrap:** below 0 goes to 10 over the plan, so you can reach any count with L.
- **Timed sets:** A starts the first one, then work and rest run by themselves. A during a set ends it early and logs the seconds you did.
- **Supersets:** the face goes straight to the partner exercise and rests after the last one, using that line's rest.

**Menu:** L steps through it, A does it, hold L closes it.

| Shows | A does |
| --- | --- |
| the weight, with `U` on the day digits | adds 5 lb (2.5 kg) to this set and the exercise's later ones |
| the weight, with `d` | takes off the same |
| `nEHt` | goes to the next exercise |
| `End` | finishes the workout |

## Screen

| Screen | Main digits | Day | Lights |
| --- | --- | --- | --- |
| Exercise | its name | its place in the day | |
| Set ready | weight, then reps, e.g. `225  5` | set number | PM: add half to the weight (97.5) |
| Timed set | seconds left | set number | |
| Rest | time left | the next set's number | LAP |
| Plates | plate size | how many on each side | PM: add half (2.5). LAP: the weight can't be made exactly |
| Finished | `donE`, then the review | | |

The watch's digits can't draw every letter everywhere, so some names look a little off: `SQUAT` reads `S4UAt`.

**Plates** go from heaviest to lightest, one size per screen; press A or L for the next. `bAr` means the bar alone is enough.

**Review:** L pages through each exercise and its sets. After an exercise with a step where you made every rep, `nE` shows the weight for next time, e.g. `nE230`; type that into the databank. A leaves.

## Free lifting

With no workout in the databank the face shows `FrEE`. A counts a set and starts the rest, L picks the rest length (0:30 to 5:00), and hold L sets the count back to 0.

## Beeps

Short beeps at 3, 2 and 1 seconds left, then one longer beep. Nothing repeats, so there's nothing to silence.

## Off screen

A workout in progress keeps going when you switch to another face. A rest that ends there beeps once at the next minute, so it can be up to 59 s late.

## What it forgets

Forge has no storage yet, so a reboot or a new upload clears the workout in progress and the last review. Your lines are in the databank, not in the face.

## local.json

To change the defaults without using up a databank entry, bake them into a personal build with a `local.json` (see [All faces](README.md)):

```json
{"wger-unofficial": {"kg": 1, "bar": 20, "rest": 120, "quiet": 0}}
```

`kg` and `quiet` are 1 or 0, `bar` is the bar's weight and `rest` is in seconds. A settings line in the databank still wins, and a misspelled key fails the build.
