# Sun

[Source](sun.js) · upload [sun.min.js](sun.min.js) to the watch · [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=sun) · [All faces](README.md)

When does the sun come up? When does it go down? That's the whole face.

![The name, sunrise and sunset screens](docs/img/sun.png)

| Button | What it does |
| --- | --- |
| **ALARM** | Swap between sunrise (`r`) and sunset (`S`) |
| **LIGHT** | Light the screen for 3 seconds |

It opens with its name for two seconds, because the watch itself can only label a face `FA`, `FB` or `FC`. Press **ALARM** to skip it.

## Good to know

- **`sync` on the screen** means the watch has no location yet. Open the Ollee Watch app and sync, then come back.
- **Traveling?** Sync again when you arrive. The watch works everything out itself, from the date and the last location and time zone your phone gave it.
- Times follow your clock's 12 or 24 hour setting.
- **`----`** means it doesn't happen today. Far enough north or south, the sun can stay up or down all day.
- Checked against US Naval Observatory times for ten cities from Tromsø to Ushuaia: every one is within a minute. Hills and buildings on your horizon aren't counted.
