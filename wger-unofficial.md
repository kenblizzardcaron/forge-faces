# wger for Ollee

**Unofficial. Not made by wger or Ollee.**

Your workout on your wrist. Lift, tap, rest, repeat. Then one tap on your phone logs it all.

<img src="docs/img/wger/workout.png" width="560" alt="A whole workout in four pictures. 1: your lift shows, tap ALARM to start. 2: do the set, tap ALARM when you rack it. 3: rest until the beep, then back to 2. 4: done, sync your phone and it is logged.">

[**Get it: wger.kenblizzardcaron.com**](https://wger.kenblizzardcaron.com) · [Try it in your browser](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial)

## Know your watch

<img src="docs/img/wger/buttons.png" width="560" alt="The buttons. LIGHT, top left: pause. MODE, bottom left: other watch screens, your workout keeps going. ALARM, bottom right: start, and set done.">

<img src="docs/img/wger/screen.png" width="560" alt="What the numbers mean. Big number on the left: weight. Bottom right: reps. Top right: set number. For bodyweight the weight is blank.">

## Lifting

<img src="docs/img/wger/start.png" width="560" alt="Ready to go. Your first lift is up. tap LIGHT: Pick a different lift. tap ALARM: START.">

<img src="docs/img/wger/lift.png" width="560" alt="Lift. 225 lb. 5 reps. Set 2. tap LIGHT: Pause. hold LIGHT: Finish early. tap ALARM: SET DONE. hold ALARM: Fix last set.">

<img src="docs/img/wger/rest.png" width="560" alt="Rest. Counts down. Beeps when it's time to lift. tap LIGHT: Pause. hold LIGHT: Finish early. tap ALARM: Skip the rest. hold ALARM: Fix last set.">

<img src="docs/img/wger/done.png" width="560" alt="Workout done. Now tap Sync watch on your phone. LIGHT: nothing. tap ALARM: Back to the start. hold ALARM: Fix last set.">

## Phone rings. Miss a rep. Gotta bail.

<img src="docs/img/wger/pause.png" width="560" alt="Paused. The clock is stopped. tap LIGHT: Keep going. hold LIGHT: Finish early. tap ALARM: Keep going. hold ALARM: Fix last set.">

<img src="docs/img/wger/fix.png" width="560" alt="Missed a rep?. Hold ALARM to get here. The set number blinks. tap LIGHT: 1 rep less. hold LIGHT: Finish early. tap ALARM: Save it.">

<img src="docs/img/wger/end.png" width="560" alt="Finish early?. Hold LIGHT to get here. tap LIGHT: No, keep going. tap ALARM: Yes, I'm done.">

## Special sets

<img src="docs/img/wger/amrap.png" width="560" alt="Max-rep set (AMRAP). After the set it asks how many you got. tap LIGHT: 1 rep more. hold LIGHT: Finish early. tap ALARM: Save it.">

<img src="docs/img/wger/timed.png" width="560" alt="Timed set. Planks and holds. Sets and rests run by themselves. tap LIGHT: Pause. hold LIGHT: Finish early. tap ALARM: Stop the set now.">

**Supersets:** it jumps straight to the second lift, then rests.

## Other screens

<img src="docs/img/wger/saved.png" width="560" alt="Logged. Your phone has the workout. LIGHT: nothing. tap ALARM: Back to the start.">

<img src="docs/img/wger/free.png" width="560" alt="No workout loaded. It still counts sets and times your rest. tap LIGHT: Change rest time. hold LIGHT: Sets back to 0. tap ALARM: Set done, rest.">

## Set it up

**You need:** an Ollee Watch with Forge, a free [wger](https://wger.de) account with a workout in it, and Chrome or Edge on Android or a computer. **iPhone or iPad:** Safari and Chrome won't work there. The free [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser might, but it's untested.

**Put it on your watch (once)**

1. Download [the watch face](https://wger.kenblizzardcaron.com/wger-unofficial.min.js) on your phone.
2. In the Ollee Watch app: **Settings → Forge Apps → Load from file**. Pick it, choose a slot, tap **Send to watch**.
3. Press **MODE** on the watch until you see `FA`, `FB` or `FC`. Not there? Turn that slot on under **Faces**.

**Then, every workout**

<img src="docs/img/wger/phone.png" width="560" alt="On your phone. 1: sign in once with your wger API key. 2: tap Sync watch before you lift. 3: sync again after, and it says Logged to wger.">

**Sync right after you lift.** If the watch restarts first, that workout is gone.

## Not working?

| Problem | Do this |
| --- | --- |
| Phone can't find the watch | Close the Ollee Watch app. Then hold ALARM on the watch's normal clock screen and try again |
| Tapped ALARM twice by accident | You're fine. It ignores taps for 2 seconds after a set |
| Letters look weird | Normal. Watch digits can't draw every letter, so `SQUAT` looks like `S4UAt` |
| Reps are wrong | Hold ALARM and fix them before you sync |

---

wger was picked because it's an open platform anyone can build on. This isn't connected to the wger project. Bluetooth notes from [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit). [Developer details](docs/wger-for-developers.md) · [Source](wger-unofficial.js) · [All faces](README.md)
