# wger (unofficial) Phase 0: Tools and Watch Check Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the repo's tools up to the current Forge API and find out, on Ken's watch, whether the databank and browser Bluetooth work.

**Architecture:** Three tool updates (emulator submodule, test harness, minifier names), then a throwaway probe face and a one-page Bluetooth tester. The probe is never shipped or listed.

**Tech Stack:** Node built-ins and `node --test`, terser via `face-build.js`, plain HTML with Web Bluetooth, adb.

**Spec:** `docs/superpowers/specs/2026-12-30-wger-design.md`

**Delegation:** Tasks 1–4 are haiku subagent units, gated by `node --test` (Task 1 also by `tools/build-site.sh`). Task 5 is controller (Opus) work with Ken.

## Global Constraints

- Work on branch `wger`. No pushes 9 AM–5 PM MT, Mon–Fri. No PRs.
- Existing faces must not change behaviour: all 203 current tests keep passing.
- The harness uses Node built-ins only. Comments say why, at most 3 lines.
- Forge service `c6fb0001-a37d-40ac-89be-887d25e1f5b3`, RX `c6fb0002-…` (phone writes, ≤ 20 bytes), TX `c6fb0003-…` (watch notifies).

## Review Focus

1. After the submodule bump, `damage()` can never flag anything, because the new table clears both bars itself (Task 1 test `damage still flags letters that lose a bar`).
2. The minifier renaming a hook the watch calls by name (Task 3 test `every hook name survives the build`).
3. `clock_second` still firing after the face leaves the screen (Task 2 test `seconds stop off screen`).
4. The browser hiding the watch because it doesn't advertise the Forge service (Task 4: the page falls back to listing all devices).
5. The Ollee app holding the watch's only connection (Task 5: disconnect it first).

---

### Task 1: Current emulator, and a word check that still works

**Files:** Modify: `upstream` (submodule), `test/lcd-helpers.js`. Create: `test/lcd-helpers.test.js`

**Interfaces:** Produces `damage(main: string) -> string[]`, same name and return shape as today.

- [ ] **Step 1:** Write the failing test:

```js
test('damage still flags letters that lose a bar', () => {
  for (const w of ['  dEAd', '  PULL', ' SQUAt', 'L     ']) assert.notDeepEqual(damage(w), [], w);
  for (const w of [' bEnCH', '977  5', '745  5', ' donE ', ' nE230', '   dAY']) assert.deepEqual(damage(w), [], w);
});
```

- [ ] **Step 2:** `git -C upstream fetch && git -C upstream checkout da7d934`. Run `node --test test/lcd-helpers.test.js`. Expected: FAIL on `  dEAd`.
- [ ] **Step 3:** In `damage()`, compare cells 0 and 2 with the same character at position 5: flag it if bar `a` or `d` is lit there and not in the tied cell. `7` is exempt (it has its own shape there); `L` stays always flagged. Update the comment.
- [ ] **Step 4:** Run `node --test` (expected: all pass) and `tools/build-site.sh "$(mktemp -d)/site"` (expected: both patches apply, exit 0). If a face's word now fails, stop and report it; don't change the face.
- [ ] **Step 5:** Commit `chore: emulator at da7d934; word check compares with the plain cell`.

### Task 2: Harness speaks the newer API

**Files:** Modify: `tools/harness.js`, `test/harness.test.js`

**Interfaces:** Produces, for every later face test:
- `loadFace(file, opts)` / `loadSource(code, opts)`, `opts.databank: string[]` (optional)
- `w.databank` (live array; changing it changes what the face reads), `w.sent: string[]`, `w.rx(data)`, `w.connect(on)`, `w.reboot()` (fresh script state, same clock and databank, then `init` and `enter`)
- `E_BLE_CONNECT = 1 << 10`, `E_BLE_DISCONNECT = 1 << 11`, `E_CLOCK_SECOND = 1 << 12`; the first two are also valid for `Ollee.subscribe`

- [ ] **Step 1:** Write the failing tests:

```js
const SEC = 'var n = 0; const subscribe = E_CLOCK_SECOND; function clock_second() { n++; }';
test('seconds tick on screen', () => { const w = loadSource(SEC); w.advance(3000); assert.equal(w.ctx.n, 3); });
test('seconds stop off screen', () => {
  const w = loadSource(SEC); w.setActive(false); w.advance(5000); assert.equal(w.ctx.n, 0);
  w.setActive(true); w.advance(2000); assert.equal(w.ctx.n, 2);
});
test('seconds use no timer slot', () => {
  const w = loadSource(SEC + 'function enter() { ids = [1, 2, 3, 4].map(() => Ollee.setTimeout(function () {}, 9)); } var ids;');
  assert.deepEqual([...w.ctx.ids], [0, 1, 2, 3]);
});
test('databank reads live, 20 characters, undefined past 9', () => {
  const w = loadSource('function d(i) { return Ollee.databank(i); }', { databank: ['A SQUAT 5x5 225 3:00 extra'] });
  assert.equal(w.ctx.d(0), 'A SQUAT 5x5 225 3:00'); assert.equal(w.ctx.d(1), ''); assert.equal(w.ctx.d(10), undefined);
  w.databank[1] = 'DIPS 8-4'; assert.equal(w.ctx.d(1), 'DIPS 8-4');
});
test('bluetooth: send only when connected, rx and connect hooks', () => {
  const w = loadSource('var got = ""; const subscribe = E_BLE_RX + E_BLE_CONNECT; function ble_connect() { got += "c"; } function ble_rx(d) { got += d; ok = Ollee.send("hi"); } var ok;');
  w.rx('1'); assert.equal(w.ctx.ok, false); w.connect(true); w.rx('2');
  assert.equal(w.ctx.got, '1c2'); assert.deepEqual(w.sent, ['hi']);
});
test('reboot clears script state, keeps the databank', () => {
  const w = loadSource('var n = 0; function a_short() { n++; } const subscribe = E_A_SHORT;', { databank: ['x'] });
  w.tap('A'); w.reboot(); assert.equal(w.ctx.n, 0); assert.equal(w.databank[0], 'x');
});
```

- [ ] **Step 2:** Run `node --test test/harness.test.js`. Expected: the six new tests FAIL.
- [ ] **Step 3:** Implement. `clock_second` is a repeating 1000 ms harness timer with no slot id, started on enter when subscribed. `Ollee.connected()` reports `connect()`; `Ollee.send` returns `false` when disconnected, empty or over 256 bytes. `ctx` on the wrapper becomes a getter so it follows a reboot.
- [ ] **Step 4:** Run `node --test`. Expected: all pass.
- [ ] **Step 5:** Commit `test: harness gains seconds, databank, bluetooth and reboot`.

### Task 3: The minifier keeps every hook name

**Files:** Modify: `face-build.js` (`RESERVED`), `test/face-build.test.js`

- [ ] **Step 1:** Write the failing test: minify, with `TERSER_OPTIONS`, a script declaring an empty function for each of `init enter exit a_short a_long l_short l_long tilt tap button ble_rx ble_connect ble_disconnect clock_minute clock_hour clock_second`, and assert the output contains `function <name>(` for each. Name it `every hook name survives the build`.
- [ ] **Step 2:** Run it. Expected: FAIL on `ble_connect`.
- [ ] **Step 3:** Add `clock_second`, `ble_connect` and `ble_disconnect` to `RESERVED`.
- [ ] **Step 4:** Run `node --test && node build.js && git diff --stat -- '*.min.js'`. Expected: all pass, and no change to the three existing `.min.js` files.
- [ ] **Step 5:** Commit `build: keep the per-second and bluetooth hook names`.

### Task 4: Probe face and Bluetooth page

**Files:** Create: `tools/probe/probe.js`, `tools/probe/build.js`, `tools/probe/index.html`, `test/probe.test.js`. Modify: `.gitignore` (`tools/probe/probe.min.js`)

**Interfaces:** Consumes the Task 2 harness. The face has four pages; **L** steps through them, the day digits show the page, and the colon toggles every `clock_second()`.

| Page | Shows | A |
| --- | --- | --- |
| 1 | ` OK 20` if `databank(0) === 'A SQUAT 5x5 225 3:00'`, else `no` and its length, right-aligned in 4 | reads again |
| 2 | how many workouts are held | adds one: 10 exercises × 5 `[5, 225]` sets |
| 3 | milliseconds to split and `parseFloat` ten 20-character lines | runs it again |
| 4 | messages received; LAP while connected | nothing |

- [ ] **Step 1:** Write failing tests, one per page: page 1 with the exact line (` OK 20`), and with `['nope']` (`no   4`); page 2 after three A presses (`     3`); page 4 with `w.connect(true); w.rx('ping 1')` giving `w.sent` `['echo:ping 1']`, LAP on and `     1`; and the colon differing one second apart.
- [ ] **Step 2:** Run `node --test test/probe.test.js`. Expected: FAIL, file not found.
- [ ] **Step 3:** Write `probe.js` (ES5, no regular expressions) and `build.js`, which writes `probe.min.js` next to it with `TERSER_OPTIONS`.
- [ ] **Step 4:** Write `index.html`: one **Connect** button and a plain-text log. It logs whether `navigator.bluetooth` exists; requests a device filtered by the Forge service, with a second button **Show all devices** using `acceptAllDevices` and `optionalServices`; subscribes to TX; writes `ping 1` to `ping 5` one at a time, waiting up to 3 s for each `echo:ping N`; then logs `PASS 5/5, average N ms` or `FAIL` with the error's name and message.
- [ ] **Step 5:** Run `node --test && node tools/probe/build.js`. Expected: all pass, and `probe.min.js` under 8158 bytes.
- [ ] **Step 6:** Commit `tools: probe face and bluetooth page for the watch check`.

### Task 5: Watch check (controller, with Ken)

One named step at a time. Drive the phone over adb where possible, after asking. The probe goes in a Forge slot Ken says is free.

- [ ] **Step 1: Can this watch load a face?** In the **Ollee Watch** app on the **Pixel 7**: Settings shows **Forge Apps**. If it doesn't, stop: everything on the watch waits for that, and Ken decides whether to build ahead in the emulator.
- [ ] **Step 2:** Push `probe.min.js` to the phone's Download folder. Ken loads it with **Load from file** and types `A SQUAT 5x5 225 3:00` as databank entry 1 (note what was there first, and put it back afterwards).
- [ ] **Step 3: Databank.** Page 1 shows ` OK 20`. Restart the watch if Ken knows a safe way; page 1 still shows ` OK 20`. Record the colon ticking (the minified per-second hook works on the watch).
- [ ] **Step 4: Memory and speed.** Page 2 reaches 10 without the face stopping. Record page 3's number.
- [ ] **Step 5: Bluetooth.** Serve `tools/probe` on the Pi, `adb -s <Pixel> reverse tcp:8123 tcp:8123`, disconnect the Ollee app and Gadgetbridge from the watch, and open `http://localhost:8123` (localhost counts as secure). Try **Vanadium** first, the only browser installed. If it has no Web Bluetooth, ask Ken which Chromium browser he's willing to install.
- [ ] **Step 6:** Write the answers into the spec's "Not yet known" paragraph, with the watch's firmware and app versions. Remove the probe from the watch and the phone.
- [ ] **Step 7:** Commit `docs: wger watch check results`.

**What the answers decide:** Phase 1 starts once Steps 1–3 pass. Memory under 3 workouts, or parsing over 500 ms, goes back to the spec. A Bluetooth failure doesn't stop phases 1 or 2.
