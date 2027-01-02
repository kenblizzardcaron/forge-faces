# forge-faces

Custom watch faces for the [Ollee Watch](https://www.olleewatch.com), written for
[Ollee Watch Forge](https://github.com/olleewatch/forge_emulator), the watch's built-in JavaScript platform.

| Face | Guide | Try it | What it does |
| --- | --- | --- | --- |
| [multitimer.js](multitimer.js) (upload [multitimer.min.js](multitimer.min.js)) | [multitimer.md](multitimer.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=multitimer) | Feature-parity replacement for the official TIMER face, with up to three timers running at once. |
| [repladder.js](repladder.js) (upload [repladder.min.js](repladder.min.js)) | [repladder.md](repladder.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=repladder) | Progression coach for counted or timed exercises: paced sets with beeps and a countdown to the next set (or through a hold), with five slots where you pick reps or a hold and the last level, a computed ladder that offers a small step up after each session, and a week plan that opens on today's slot. |
| [fastzone.js](fastzone.js) (upload [fastzone.min.js](fastzone.min.js)) | [fastzone.md](fastzone.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=fastzone) | Intermittent fasting timer: start or end a fast now or backdated, count down to a whole-hour goal (16:8, 18:6, 23:1…) through five fasting zones, one beep at the goal, and stats for the week, streak, average, longest and the last 30 fasts. |
| [wger-unofficial.js](wger-unofficial.js) (upload [wger-unofficial.min.js](wger-unofficial.min.js)) | [wger-unofficial.md](wger-unofficial.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial) | **wger for Ollee**: your [wger](https://wger.de) workout on the watch: start, pause, finish, and [one tap logs it](https://wger.kenblizzardcaron.com). Unofficial, no connection to the wger project |
| [sun.js](sun.js) (upload [sun.min.js](sun.min.js)) | [sun.md](sun.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=sun) | Today's sunrise and sunset, and nothing else. |
| [moon.js](moon.js) (upload [moon.min.js](moon.min.js)) | [moon.md](moon.md) | [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=moon) | Tonight's moon: a picture of its phase, how much is lit, moonrise and moonset. |

## Try a face

The hosted emulator links are the easiest way to share a face. To put one on the watch (Forge Beta 2), get its `.min.js` onto your phone and load it in the Ollee Watch app under **Settings > Forge Apps > Load from file**, then send it to Forge A, B or C; see Ollee's [Deploying to your watch](https://github.com/olleewatch/forge_emulator/blob/main/docs/guides/deploying-to-watch.md).

**From a computer**, with an Android phone connected over adb: `tools/send-to-watch.py wger-unofficial.min.js -s A -v 2.5` does all of that in a minute or two and prints one line. It won't overwrite another face unless you add `--replace`, and `--dry-run` stops before sending.

**Hosted:** open a face's **Open in emulator** link above, on a phone or a computer. The face starts by itself. After changing the databank there, press **M** twice to leave the face and come back.

**Local copy of the [Forge emulator](https://github.com/olleewatch/forge_emulator):**

1. Open its `index.html`.
2. **Load file** → for example `multitimer.min.js` (or paste it into the editor).
3. Click **Run**.

Each face comes as readable source (`name.js`) and a minified build (`name.min.js`). Forge scripts must fit in 8158 bytes, so **upload a `.min.js`** to the watch; read the `.js`. The emulator runs either, and only warns when a script is over the limit.

To rebuild both faces after editing their source: `npm install terser@5 && node build.js`; run the tests with `node --test`. Top-level names are shortened; the hook names the watch calls and `subscribe` are kept.

To bake your own defaults into a personal build, put them in a `local.json` (gitignored), e.g. `{"repladder": {"profiles": [{"name": "PUSH", "level": 39}]}}` (see [repladder.md](repladder.md#localjson)); `node build.js` then also writes `repladder-local.min.js` (gitignored) to upload instead, plus `repladder-local.js` so a local emulator opens it with `?face=repladder-local`. Keys are the names in the face's `var settings` line (plus `profiles` and `week` for repladder and `presets` for multitimer), and a misspelled key fails the build.

## Hosted emulator

[kenblizzardcaron.github.io/forge-faces](https://kenblizzardcaron.github.io/forge-faces/) is Ollee's [Forge emulator](https://github.com/olleewatch/forge_emulator) with a few patches, and this repo's faces under [`faces/`](https://kenblizzardcaron.github.io/forge-faces/faces/).

- `upstream/` is a submodule pinned to an upstream commit; `patches/*.patch` are applied on top, in order, by `tools/build-site.sh`.
- [`0001-touch-support.patch`](patches/0001-touch-support.patch): press and hold the on-screen buttons on phones and tablets (upstream [PR #2](https://github.com/olleewatch/forge_emulator/pull/2)).
- [`0002-face-url-param.patch`](patches/0002-face-url-param.patch): `?face=<name>` preloads `faces/<name>.js`, with its prebuilt `.min.js` in the minified tab, e.g. [`?face=multitimer`](https://kenblizzardcaron.github.io/forge-faces/?face=multitimer) or [`?face=repladder`](https://kenblizzardcaron.github.io/forge-faces/?face=repladder).
- [`0003-phone-layout.patch`](patches/0003-phone-layout.patch): a one-column layout with large buttons on phones, and `?face=` links that open with the face running.
- [`0004-renamed-faces.patch`](patches/0004-renamed-faces.patch): links to a face's old name open it under its new one.
- A weekly build runs against upstream `main`. If a patch stops applying, the build fails and the last good site stays up: rebase the patch, or delete it once upstream has the change.
- To add a patch: edit in `upstream/`, then `git -C upstream diff > patches/000N-name.patch` and `git -C upstream checkout .`.

## License

The faces and tools here are [GPL-3.0](LICENSE). The emulator in `upstream/` and the patches to it are derived from Ollee's code, which carries no license; they are shared here in good faith.
