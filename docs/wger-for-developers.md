# wger for Ollee, for developers

[Back to the guide](../wger-unofficial.md). Nobody needs this to work out.

The app writes the workout into the watch's databank, one exercise an entry: `NAME PLAN [weight] [rest]`. An entry holds 20 characters, so one starting with `>` carries on the one before it, and `;` parts exercises when a long workout is packed. More sets follow as `3x5` with their own weight and rest, or keep the last ones: `BENCH 1x10 45 1:00 1x8 95 3x5 185 3:00`. Your own entries stay while there's room.

| Plan | Means |
| --- | --- |
| `5x5` | 5 sets of 5 |
| `3x12+` | the last set is as many as you can |
| `8,7,6` or `17-13` | reps set by set |
| `8x20s` | timed sets |

Rest is `3:00` or `45s`, or `@2:15` to start a set every 2:15. An entry of `=T10:00` finishes the workout in 10:00 instead: each rest is the time left, less the work still to do, shared by the rests left, and never under 15 seconds. Work is reps times the pace, `/4` for 4 seconds a rep (3 if not given). `&` before a name makes a superset with the line above. An entry of `=A` (or `=A T10:00`) runs hands-free: a 5 second lead-in, then every set lasts its reps times the pace, logs itself and starts the next rest. An entry of `=KG` makes fixing a weight move by 2.5 instead of 5. An entry of `=Q` flashes the light instead of beeping.

Over the Forge Bluetooth service the face answers `?` (version and workouts waiting), `G0` (one's start, end, plan and size), `E00` (an exercise's sets, ending in `w` if a weight was changed), `W00` (its weights), `K` and a start time (saved, forget it) and `P` (a new plan is in the databank). Each answer ends in `~` and its length.

A personal build can change the defaults with a `local.json` (see [All faces](../README.md)): `{"wger-unofficial": {"rest": 120, "quiet": 1}}`.

**Credit:** writing the databank over Bluetooth builds on the protocol notes in [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit).

**Pictures:** the screens and button labels in the guide come from [guide-cards.js](../tools/guide-cards.js). A test plays each one on the face, and [guide-pictures.js](../tools/guide-pictures.js) draws them.
