# wger (unofficial)

[Source](wger-unofficial.js) · upload [wger-unofficial.min.js](wger-unofficial.min.js) to the watch · [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial) · [All faces](README.md)

Your [wger](https://wger.de) workout on your wrist. The [wger page](https://kenblizzardcaron.com/ollee/wger-unofficial/) sends today's workout to the watch over Bluetooth, and the face walks you through it: the weight and reps for each set, the rest with a 3-2-1 countdown, supersets, max-rep sets, timed work, the plates to load, and a review of what you lifted at the end. Afterwards the page logs your sets to wger.

**Unofficial.** This face and its page have no connection to the wger project and aren't made or endorsed by it. wger was chosen because it's an open platform that anyone can build on.

**Not tested on a watch yet.** Sending a workout works on a real Ollee Watch. The face itself has only run in the emulator and in automated tests, because it needs Forge, which Ollee hasn't opened to everyone yet.

## What you need

- **A wger account** with an active routine. It's free at [wger.de](https://wger.de), or use your own wger server.
- **An Ollee Watch.** Sending works without Forge. The face needs Forge Apps in the Ollee Watch app.
- **Chrome, Edge or Vanadium on Android, or Chrome or Edge on a computer.** Safari and Firefox can't send over Bluetooth; there, the page lets you copy the workout instead.

## Send today's workout

1. Open the [wger page](https://kenblizzardcaron.com/ollee/wger-unofficial/) and sign in with an API key. You make one in wger under User settings, API key. It stays in your browser and goes only to your wger server.
2. Check the workout. You can pick another day, or change the short names the watch shows.
3. On the watch, go to the clock screen and hold ALARM for a couple of seconds.
4. Tap **Send to watch** and pick your watch. Keep the page open until it says the workout is on the watch.

If it can't connect, close the Ollee Watch app and hold ALARM again: the watch talks to one device at a time.

**Your own databank entries** stay on the watch after the workout while there's room for all ten. If some come off, **Put my old entries back** returns them.

## Log it afterwards

Under "After your workout", change any set that went differently and tap **Log to wger**. Without a connection the workout is saved in your browser and sent later.

**Adding reps:** for each exercise you can let the page add reps in wger when you made every set. It adds them one set at a time, in turn, up to the total you choose: 8, 7, 6, 5, 4 becomes 9, 7, 6, 5, 4, then 9, 8, 6, 5, 4. It's off until you turn it on, and it leaves exercises alone that already have rules in wger.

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
- **Supersets:** the face goes straight to the partner exercise and rests after the last one, using that exercise's rest.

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

**Review:** L pages through each exercise and its sets. A leaves.

## Free lifting

With no workout on the watch the face shows `FrEE`. A counts a set and starts the rest, L picks the rest length (0:30 to 5:00), and hold L sets the count back to 0.

## Beeps

Short beeps at 3, 2 and 1 seconds left, then one longer beep. Nothing repeats, so there's nothing to silence.

## Off screen

A workout in progress keeps going when you switch to another face. A rest that ends there beeps once at the next minute, so it can be up to 59 s late.

## What it forgets

Forge has no storage yet, so a reboot or a new upload clears the workout in progress and the last review. The workout you sent is in the databank, so it's still there.

## The lines behind it

The page writes these for you. They're here for people who build on the face or fill the databank from their own tools. Each databank entry is one exercise, up to 20 characters:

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

**Settings line (optional):** an entry that starts with `=`. `=KG 20 90` means kilograms, a 20 kg bar and a 90 s default rest. Add `Q` to flash the light instead of beeping. Without a settings line it's pounds, a 45 lb bar and 90 s.

The face rereads the databank when you open it on an exercise name with nothing logged yet, and when you leave the review. Once you start, the workout keeps the lines it began with.

**Steps:** after an exercise with a step where you made every rep, the review shows the weight for next time, e.g. `nE230`.

## local.json

To change the defaults without using up a databank entry, bake them into a personal build with a `local.json` (see [All faces](README.md)):

```json
{"wger-unofficial": {"kg": 1, "bar": 20, "rest": 120, "quiet": 0}}
```

`kg` and `quiet` are 1 or 0, `bar` is the bar's weight and `rest` is in seconds. A settings line in the databank still wins, and a misspelled key fails the build.
