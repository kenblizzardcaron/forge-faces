# wger for Ollee, for developers

[Back to the guide](../wger-unofficial.md). Nobody needs this to work out.

The app packs the workout into the watch's databank, and the face unpacks it. Nobody types it, so it isn't readable. [wger-code.js](../tools/wger-code.js) packs, `readPlan()` in [wger-unofficial.js](../wger-unofficial.js) unpacks, and a test checks they agree on 1,500 random workouts.

The entries are joined, 20 characters each, from the first one on:

| Characters | Hold |
| --- | --- |
| 1 | how many entries the workout takes, as the character 33 + n |
| 2 | a checksum, so your own notes are never read as a workout |
| the rest | the workout as bits, 13 in every two characters from `!` to `~` |

The bits, highest first. A choice is one bit, then the short form (0) or the long one (1):

| Part | Bits |
| --- | --- |
| Settings | hands-free 1, silent 1, kilos 1, finish time 1 (then 13 of seconds) |
| Name | up to 6 letters of 5, ended by 0 when shorter |
| Kind | 1, then if set: superset, timed, last set is max reps, a set every so often (1 each) |
| Pace | 1, then if it changed: 6 of seconds a rep (3 to begin with) |
| Sets in a run, less 1 | 2 or 6 |
| Reps | 1 if they move by one each set (not sent for a single set), then 1 for up; then 5 or 12 |
| Weight | 1, then if it changed: 8 of 2.5s, or 17 of hundredths |
| Rest | 1, then if it changed: 5 of 15 seconds, or 12 of seconds |
| More | 1 for another run of sets; after the last, 1 for another exercise |

With a finish time, each rest is the time left, less the work still to do, shared by the rests left, and never under 15 seconds. Hands-free gives a 5 second lead-in, then every set lasts its reps times the pace, logs itself and starts the next rest. Tests and pictures write workouts by hand as `BENCH 1x10 45 1:00 3x5 185 3:00`; [wger-text.js](../tools/wger-text.js) reads that.

Over the Forge Bluetooth service the face answers `?` (version and workouts waiting), `G0` (one's start, end, plan and size), `E00` (an exercise's sets, ending in `w` if a weight was changed), `W00` (its weights), `K` and a start time (saved, forget it) and `P` (a new plan is in the databank; `no` means it can't be read). Each answer ends in `~` and its length.

A personal build can change the defaults with a `local.json` (see [All faces](../README.md)): `{"wger-unofficial": {"quiet": 1}}`.

**Credit:** writing the databank over Bluetooth builds on the protocol notes in [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit).

**Pictures:** the screens and button labels in the guide come from [guide-cards.js](../tools/guide-cards.js). A test plays each one on the face, and [guide-pictures.js](../tools/guide-pictures.js) draws them.
