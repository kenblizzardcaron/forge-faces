# wger for Ollee

**Unofficial. Not made by wger or Ollee.**

[Source](wger-unofficial.js) · upload [wger-unofficial.min.js](wger-unofficial.min.js) to the watch · [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial) · [All faces](README.md)

<img src="docs/img/wger-unofficial.png" width="240" alt="The watch showing 225 lb for 5 reps, set 1">

Your [wger](https://wger.de) workout on your wrist. Start it, pause it, finish it. One tap on your phone then logs it to wger and loads the next one.

This has no connection to the wger project, which didn't make or endorse it. wger was chosen because it's an open platform that anyone can build on.

## What you need

- **A free [wger](https://wger.de) account** with a current routine, or your own wger server.
- **An Ollee Watch with Forge** (Ollee Watch app 1.0.8 or newer).
- **The app at [wger.kenblizzardcaron.com](https://wger.kenblizzardcaron.com)**, in Chrome, Edge or Vanadium on Android, or Chrome or Edge on a computer. Safari can't connect to the watch, so an iPhone or iPad can only show your workout.

## Set it up

1. In the Ollee Watch app, open Settings, Forge Apps, Load from file, and send `wger-unofficial.min.js` to a Forge slot.
2. Open [wger.kenblizzardcaron.com](https://wger.kenblizzardcaron.com) and sign in with your wger API key. It stays in your browser.
3. Close the Ollee Watch app, tap **Sync watch** and pick your watch.

After a workout, tap **Sync watch** again. Sync soon: Forge has no storage yet, so a restart of the watch loses a finished workout that wasn't collected.

## Buttons

| Button | What it does |
| --- | --- |
| **ALARM** | Starts the workout. Then press it after each set. During a rest it skips to the next set |
| **LIGHT** | Pauses, and carries on. Before you start, it picks another exercise |
| Hold **ALARM** | Fixes the last set: LIGHT takes off a rep, ALARM keeps it |
| Hold **LIGHT** | Finishes early: ALARM confirms, LIGHT carries on |

- ALARM does nothing for 2 seconds after a set, so a double press can't skip your rest.
- A max-rep set asks for your count straight away; LIGHT adds a rep.
- After the first timed set, work and rest run by themselves.
- A superset goes straight to the partner exercise and rests after the last one.
- Rests beep at 3, 2 and 1 seconds, then once more. On another face, a rest that ends beeps at the next minute.

## Screen

| Shows | Means |
| --- | --- |
| `PUSHUP` | the exercise. Press ALARM to start |
| `225  5` | 225 lb for 5 reps, with the set number at the top right. PM adds half to the weight |
| `1:30` with LAP | resting |
| `PAUSE` | paused |
| `End` | finish early? |
| `donE` | finished, with the number of workouts waiting for your phone |
| `SAVEd` | your phone has them |
| `FrEE` | no workout on the watch. ALARM counts a set and rests, LIGHT picks the rest |

Some digits can't draw every letter, so a P can lose its top bar and `SQUAT` reads `S4UAt`.

## For people building on it

The app writes the workout into the watch's databank, one exercise a line, up to 20 characters: `NAME PLAN [weight] [rest]`. Your own entries stay while there's room.

| Plan | Means |
| --- | --- |
| `5x5` | 5 sets of 5 |
| `3x12+` | the last set is as many as you can |
| `8,7,6` or `17-13` | reps set by set |
| `8x20s` | timed sets |

Rest is `3:00` or `45s`, or `@2:15` to start a set every 2:15. `&` before a name makes a superset with the line above. An entry of `=Q` flashes the light instead of beeping.

Over the Forge Bluetooth service the face answers `?` (workouts waiting), `G0` (one's start, end, plan and size), `E00` (an exercise's sets), `K` and a start time (saved, forget it) and `P` (a new plan is in the databank). Each answer ends in `~` and its length.

A personal build can change the defaults with a `local.json` (see [All faces](README.md)): `{"wger-unofficial": {"rest": 120, "quiet": 1}}`.

**Credit:** writing the databank over Bluetooth builds on the protocol notes in [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit).
