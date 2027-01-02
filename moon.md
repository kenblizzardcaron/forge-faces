# Moon

[Source](moon.js) · upload [moon.min.js](moon.min.js) to the watch · [Open in emulator](https://kenblizzardcaron.github.io/forge-faces/?face=moon) · [All faces](README.md)

Tonight's moon on your wrist, with a little picture that fills up through the month.

![The name, phase, light, moonrise and moonset screens](docs/img/moon.png)

| Button | What it does |
| --- | --- |
| **ALARM** | Next screen: phase, light, moonrise, moonset |
| **LIGHT** | Light the screen for 3 seconds |

## Screens

| Corner | Shows |
| --- | --- |
| `P` | The phase: picture and name |
| `L` | How much of the moon is lit, 0 to 100 percent |
| `r` | Moonrise today |
| `S` | Moonset today |

## Phases

| On the watch | Phase |
| --- | --- |
| `nEW` | New moon |
| `CrH` | Waxing crescent |
| `Fqu` | First quarter |
| `GbH` | Waxing gibbous |
| `FLL` | Full moon |
| `GbN` | Waning gibbous |
| `Lqu` | Last quarter |
| `CrN` | Waning crescent |

These are Ollee's own short names. Names ending in `H` are growing, names ending in `N` are shrinking. South of the equator the picture is flipped, like the real moon.

It opens with its name for two seconds, because the watch itself can only label a face `FA`, `FB` or `FC`. Press **ALARM** to skip it.

## Good to know

- **`sync` on the screen** means the watch has no location yet. Open the Ollee Watch app and sync, then come back.
- **Traveling?** Sync again when you arrive. The watch works everything out itself, from the date and the last location and time zone your phone gave it.
- Times follow your clock's 12 or 24 hour setting.
- **`----`** means it doesn't happen today. About once a month the moon doesn't rise, or doesn't set, between one midnight and the next.
- Checked against US Naval Observatory times for ten cities: moonrise and moonset are within 2 minutes, and the light within 2 percent. Very near the poles, a moon that only just clears the horizon can be missed.
