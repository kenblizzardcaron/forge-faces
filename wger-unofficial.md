# wger for Ollee

**Unofficial. Not made by wger or Ollee.**

Your workout on your wrist. Work, tap, rest, repeat. Then one tap on your phone logs it all.

[**Open the app**](https://wger.kenblizzardcaron.com) · [Try the watch face in your browser](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial)

**[Before](#before-your-workout)** · **[During](#during-your-workout)** · **[After](#after-your-workout)** · [Not working?](#not-working)

## Before your workout

### You need

- **An Ollee Watch with Forge** (Ollee Watch app 1.0.8 or newer)
- **A free [wger](https://wger.de) account** with a workout in it
- **An Android phone or a computer** with Chrome or Edge

**Only have an iPhone or iPad?** It probably won't work yet. Safari and Chrome there can't connect to the watch. The free [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser might, but it's untested.

### First time only: put it on your watch

1. Download [the watch face](https://wger.kenblizzardcaron.com/wger-unofficial.min.js) on your phone.
2. In the Ollee Watch app: **Settings → Forge Apps → Load from file**. Pick it, type version 2.4, choose a slot, tap **Send to watch**.
3. Press **MODE** on the watch until you see `FA`, `FB` or `FC`. Not there? Turn that slot on under **Faces**.

### Every time: load your workout

1. Close the Ollee Watch app.
2. Open [wger.kenblizzardcaron.com](https://wger.kenblizzardcaron.com). The first time, sign in with your [wger API key](https://wger.de/en/user/api-key).
3. Tap **Sync watch** and pick your watch.

<img src="docs/img/wger/phone-before.png" width="560" alt="On your phone, before. 1: sign in once with your wger API key. 2: today's workout shows. Tap Sync watch.">

**Heads up: it uses your databank.** Your workout goes in the watch's 10 databank entries. Your own entries stay if there's room, but a long workout can push them out. **Settings** on your phone can put them back.

### Change your workout

Tap **Edit this workout**. Add, swap, move or remove exercises. Change sets, reps, weight and rest. It saves to wger for you.

<img src="docs/img/wger/phone-edit.png" width="560" alt="Editing on your phone. 1: set how many minutes the workout should take. 2: swap the exercise, change the sets, the reps and the seconds per rep.">

**Finish in a set time:** say 10 minutes and 3 seconds per rep. The watch turns all the time left into rest. Finish a set early and you get more.

**Warm-up sets:** tap **Set each one separately**, then give each set its own reps and weight.

### Chase a goal

<img src="docs/img/wger/phone-goal.png" width="560" alt="Goals on your phone. 1: a goal of reps in one set, with every stop on the way and about how long each takes. 2: a goal weight, and how much to add each time.">

Tap **Set a goal** under an exercise. Make every set and the next workout gets a little harder. Miss some and it stays put.

- **Reps in one set:** first it adds reps. Once you hit your number in all, it packs them into fewer sets until it's one
- **Goal weight:** it adds 5 lb (or 2.5 kg) to your working sets. Warm-ups stay put

## During your workout

<img src="docs/img/wger/workout.png" width="560" alt="A whole workout in four pictures. 1: your exercise shows, tap ALARM to start. 2: do the set, tap ALARM when it's done. 3: rest until the beep, then back to 2. 4: done, sync your phone and it is logged.">

### Know your watch

<img src="docs/img/wger/buttons.png" width="560" alt="The buttons. LIGHT, top left: pause. MODE, bottom left: other watch screens, your workout keeps going. ALARM, bottom right: start, and set done.">

<img src="docs/img/wger/screen.png" width="560" alt="What the numbers mean. Big number on the left: weight. Bottom right: reps. Top right: set number. For bodyweight the weight is blank.">

### Start, work, rest

<img src="docs/img/wger/start.png" width="560" alt="Ready to go. Your first exercise is up. Tap LIGHT: Pick a different exercise. Tap ALARM: START.">

<img src="docs/img/wger/lift.png" width="560" alt="Work. 225 lb. 5 reps. Set 2. Tap LIGHT: Pause. Hold LIGHT: Finish early. Tap ALARM: SET DONE. Hold ALARM: Fix last set.">

<img src="docs/img/wger/rest.png" width="560" alt="Rest. Counts down. Beeps when it's time to work. Tap LIGHT: Pause. Hold LIGHT: Finish early. Tap ALARM: Skip the rest. Hold ALARM: Fix last set.">

### Phone rings. Miss a rep. Gotta bail.

<img src="docs/img/wger/pause.png" width="560" alt="Paused. The clock is stopped. Tap LIGHT: Keep going. Hold LIGHT: Finish early. Tap ALARM: Keep going. Hold ALARM: Fix last set.">

<img src="docs/img/wger/fix.png" width="560" alt="Missed a rep?. Hold ALARM to get here. The reps blink. Tap LIGHT: 1 rep less. Hold LIGHT: 1 rep more. Tap ALARM: Save, then weight.">

<img src="docs/img/wger/weight.png" width="560" alt="Wrong weight?. Comes after the reps. The weight blinks. Tap LIGHT: 5 lb less. Hold LIGHT: 5 lb more. Tap ALARM: Save it. Hold ALARM: Back to the reps.">

<img src="docs/img/wger/end.png" width="560" alt="Finish early?. Hold LIGHT to get here. Tap LIGHT: No, keep going. Tap ALARM: Yes, I'm done.">

### Hands-free: just follow the beeps

Turn on **Hands-free** in the app and sync. Tap **ALARM** once to start, then forget the buttons.

| You hear | Do this |
| --- | --- |
| 3 short beeps, then a long one | Go |
| One long beep | Stop and rest |
| Three long beeps | Workout done |

<img src="docs/img/wger/auto.png" width="560" alt="Hands-free. Work time left, and your reps on the right. Tap LIGHT: Pause. Hold LIGHT: Finish early. Tap ALARM: Done early, rest now.">

**Every set is logged as done.** Missed a rep? Hold ALARM and fix it. Too fast or too slow? Change **Seconds per rep** in the app. Stay on the workout screen, because the watch can't beep on time from its other screens.

### Special sets

<img src="docs/img/wger/amrap.png" width="560" alt="Max-rep set (AMRAP). After the set it asks how many you got. Tap LIGHT: 1 rep more. Hold LIGHT: 1 rep less. Tap ALARM: Save it.">

<img src="docs/img/wger/timed.png" width="560" alt="Timed set. Planks and holds. Sets and rests run by themselves. Tap LIGHT: Pause. Hold LIGHT: Finish early. Tap ALARM: Stop the set now.">

**Supersets:** it jumps straight to the second exercise, then rests.

### No workout loaded?

<img src="docs/img/wger/free.png" width="560" alt="No workout loaded. It still counts sets and times your rest. Tap LIGHT: Change rest time. Hold LIGHT: Sets back to 0. Tap ALARM: Set done, rest.">

## After your workout

<img src="docs/img/wger/done.png" width="560" alt="Workout done. Now tap Sync watch on your phone. LIGHT does nothing. Tap ALARM: Back to the start. Hold ALARM: Fix last set.">

**Sync right away.** If the watch restarts first, that workout is gone.

<img src="docs/img/wger/phone-after.png" width="560" alt="On your phone, after. 1: tap Sync watch again. 2: it says Logged to wger, and your next workout is on the watch.">

Your next workout loads at the same time. If there isn't one, the watch says `SAVEd`:

<img src="docs/img/wger/saved.png" width="560" alt="Logged. Your phone has the workout. LIGHT does nothing. Tap ALARM: Back to the start.">

## Not working?

| Problem | Do this |
| --- | --- |
| Phone can't find the watch | Close the Ollee Watch app. Then hold ALARM on the watch's normal clock screen and try again |
| Tapped ALARM twice by accident | You're fine. It ignores taps for 2 seconds after a set |
| Reps or weight are wrong | Hold ALARM and fix them before you sync |
| Letters look weird | Normal. Watch digits can't draw every letter, so `SQUAT` looks like `S4UAt` |

---

wger was picked because it's an open platform anyone can build on. This isn't connected to the wger project. Bluetooth notes from [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit). [Developer details](docs/wger-for-developers.md) · [Source](wger-unofficial.js) · [All faces](README.md)
