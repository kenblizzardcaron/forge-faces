// Writes the guide in both places from the one list below: wger-unofficial.md here, and the site's page and pictures.
// node tools/guide-pages.js [path to wger-ollee/public]
const fs = require('node:fs'), path = require('node:path');
const CARDS = require('./guide-cards');
const ROOT = path.join(__dirname, '..'), IMG = path.join(ROOT, 'docs/img/wger'), SITE = process.argv[2];
const APP = 'https://wger.kenblizzardcaron.com';
const says = (c, k, n) => [c[k] && `Tap ${n}: ${c[k][0]}.`, c[`H${k}`] && `Hold ${n}: ${c[`H${k}`][0]}.`].filter(Boolean).join(' ') || `${n} does nothing.`;
const card = (id) => { const c = CARDS.find((x) => x.id === id); return { img: id, alt: `${c.title}. ${c.sub} ${says(c, 'L', 'LIGHT')} ${says(c, 'A', 'ALARM')}` }; };
const PAGE = [
  { h: 'Before your workout', id: 'before' },
  { h3: 'You need' },
  { ul: ['**An Ollee Watch with Forge** (Ollee Watch app 1.0.8 or newer)', '**A free [wger](https://wger.de) account** with a workout in it', '**An Android phone or a computer** with Chrome or Edge'] },
  { p: "**Only have an iPhone or iPad?** It probably won't work yet. Safari and Chrome there can't connect to the watch. The free [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser might, but it's untested." },
  { h3: 'First time only: put it on your watch' },
  { ol: [`Download [the watch face](${APP}/wger-unofficial.min.js) on your phone.`, 'In the Ollee Watch app: **Settings → Forge Apps → Load from file**. Pick it, type version 2.4, choose a slot, tap **Send to watch**.', 'Press **MODE** on the watch until you see `FA`, `FB` or `FC`. Not there? Turn that slot on under **Faces**.'] },
  { h3: 'Every time: load your workout' },
  { ol: ['Close the Ollee Watch app.', `Open [wger.kenblizzardcaron.com](${APP}). The first time, sign in with your [wger API key](https://wger.de/en/user/api-key).`, 'Tap **Sync watch** and pick your watch.'] },
  { img: 'phone-before', alt: 'On your phone, before. 1: sign in once with your wger API key. 2: today\'s workout shows. Tap Sync watch.' },
  { p: '**Heads up: it uses your databank.** Your workout goes in the watch\'s 10 databank entries. Your own entries stay if there\'s room, but a long workout can push them out. **Settings** on your phone can put them back.' },
  { h3: 'Change your workout' },
  { p: 'Tap **Edit this workout**. Add, swap, move or remove exercises. Change sets, reps, weight and rest. It saves to wger for you.' },
  { img: 'phone-edit', alt: 'Editing on your phone. 1: set how many minutes the workout should take. 2: swap the exercise, change the sets, the reps and the seconds per rep.' },
  { p: '**Finish in a set time:** say 10 minutes and 3 seconds per rep. The watch turns all the time left into rest. Finish a set early and you get more.' },
  { p: '**Warm-up sets:** tap **Set each one separately**, then give each set its own reps and weight.' },
  { h3: 'Chase a goal' },
  { img: 'phone-goal', alt: 'Goals on your phone. 1: a goal of reps in one set, with every stop on the way and about how long each takes. 2: a goal weight, and how much to add each time.' },
  { p: 'Tap **Set a goal** under an exercise. Make every set and the next workout gets a little harder. Miss some and it stays put.' },
  { ul: ['**Reps in one set:** first it adds reps. Once you hit your number in all, it packs them into fewer sets until it\'s one', '**Goal weight:** it adds 5 lb (or 2.5 kg) to your working sets. Warm-ups stay put'] },
  { h: 'During your workout', id: 'during' },
  { img: 'workout', alt: "A whole workout in four pictures. 1: your exercise shows, tap ALARM to start. 2: do the set, tap ALARM when it's done. 3: rest until the beep, then back to 2. 4: done, sync your phone and it is logged." },
  { h3: 'Know your watch' },
  { img: 'buttons', alt: 'The buttons. LIGHT, top left: pause. MODE, bottom left: other watch screens, your workout keeps going. ALARM, bottom right: start, and set done.' },
  { img: 'screen', alt: 'What the numbers mean. Big number on the left: weight. Bottom right: reps. Top right: set number. For bodyweight the weight is blank.' },
  { h3: 'Start, work, rest' }, card('start'), card('lift'), card('rest'),
  { h3: 'Phone rings. Miss a rep. Gotta bail.' }, card('pause'), card('fix'), card('weight'), card('end'),
  { h3: 'Hands-free: just follow the beeps' },
  { p: 'Turn on **Hands-free** in the app and sync. Tap **ALARM** once to start, then forget the buttons.' },
  { table: [['You hear', 'Do this'], ['3 short beeps, then a long one', 'Go'], ['One long beep', 'Stop and rest'], ['Three long beeps', 'Workout done']] },
  card('auto'),
  { p: '**Every set is logged as done.** Missed a rep? Hold ALARM and fix it. Too fast or too slow? Change **Seconds per rep** in the app. Stay on the workout screen, because the watch can\'t beep on time from its other screens.' },
  { h3: 'Special sets' }, card('amrap'), card('timed'),
  { p: '**Supersets:** it jumps straight to the second exercise, then rests.' },
  { h3: 'No workout loaded?' }, card('free'),
  { h: 'After your workout', id: 'after' },
  card('done'),
  { p: '**Sync right away.** If the watch restarts first, that workout is gone.' },
  { img: 'phone-after', alt: 'On your phone, after. 1: tap Sync watch again. 2: it says Logged to wger, and your next workout is on the watch.' },
  { p: 'Your next workout loads at the same time. If there isn\'t one, the watch says `SAVEd`:' },
  card('saved'),
  { h: 'Not working?', id: 'help' },
  { table: [['Problem', 'Do this'], ["Phone can't find the watch", "Close the Ollee Watch app. Then hold ALARM on the watch's normal clock screen and try again"], ['Tapped ALARM twice by accident', "You're fine. It ignores taps for 2 seconds after a set"], ['Reps or weight are wrong', 'Hold ALARM and fix them before you sync'], ['Letters look weird', "Normal. Watch digits can't draw every letter, so `SQUAT` looks like `S4UAt`"]] },
];
const INTRO = 'Your workout on your wrist. Work, tap, rest, repeat. Then one tap on your phone logs it all.';

const md = (b) => {
  if (b.h) return `## ${b.h}`;
  if (b.h3) return `### ${b.h3}`;
  if (b.p) return b.p;
  if (b.ul) return b.ul.map((t) => `- ${t}`).join('\n');
  if (b.ol) return b.ol.map((t, i) => `${i + 1}. ${t}`).join('\n');
  if (b.img) return `<img src="docs/img/wger/${b.img}.png" width="560" alt="${b.alt}">`;
  return [b.table[0], ['---', '---'], ...b.table.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n');
};
fs.writeFileSync(path.join(ROOT, 'wger-unofficial.md'), `# wger for Ollee

**Unofficial. Not made by wger or Ollee.**

${INTRO}

[**Open the app**](${APP}) · [Try the watch face in your browser](https://kenblizzardcaron.github.io/forge-faces/?face=wger-unofficial)

**[Before](#before-your-workout)** · **[During](#during-your-workout)** · **[After](#after-your-workout)** · [Not working?](#not-working)

${PAGE.map(md).join('\n\n')}

---

wger was picked because it's an open platform anyone can build on. This isn't connected to the wger project. Bluetooth notes from [ollee-toolkit](https://github.com/jurrebuunk/ollee-toolkit). [Developer details](docs/wger-for-developers.md) · [Source](wger-unofficial.js) · [All faces](README.md)
`);

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const inline = (t) => esc(t).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, a, u) => `<a href="${u.startsWith(APP) ? u.slice(APP.length) || '/' : u}">${a}</a>`)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
const size = (n) => { const b = fs.readFileSync(path.join(IMG, `${n}.png`)); return `width="${b.readUInt32BE(16)}" height="${b.readUInt32BE(20)}"`; };
const html = (b) => {
  if (b.h) return `<h2 id="${b.id}">${inline(b.h)}</h2>`;
  if (b.h3) return `<h3>${inline(b.h3)}</h3>`;
  if (b.p) return `<p>${inline(b.p)}</p>`;
  if (b.ul || b.ol) { const t = b.ul ? 'ul' : 'ol'; return `<${t}>${b[t].map((x) => `<li>${inline(x)}</li>`).join('')}</${t}>`; }
  if (b.img) return `<img src="/guide/${b.img}.png" ${size(b.img)} loading="lazy" alt="${esc(b.alt)}">`;
  const [head, ...rows] = b.table;
  return `<table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
};
if (SITE) {
  const out = path.join(SITE, 'guide');
  fs.mkdirSync(out, { recursive: true });
  for (const b of PAGE) if (b.img) fs.copyFileSync(path.join(IMG, `${b.img}.png`), path.join(out, `${b.img}.png`));
  fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html>
<!-- Written by tools/guide-pages.js in forge-faces. Change it there. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>How to use wger for Ollee (unofficial)</title>
<meta name="description" content="${INTRO}">
<meta name="theme-color" content="#15181a">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app.css">
</head>
<body class="guide">
<header>
  <a class="brand" href="/">wger for Ollee <span>unofficial</span></a>
  <a class="quiet" href="/">Open app</a>
</header>
<nav aria-label="Guide"><a href="#before">Before</a><a href="#during">During</a><a href="#after">After</a><a href="#help">Help</a></nav>
<main>
<h1>How it works</h1>
<p class="lead">${INTRO}</p>
${PAGE.map(html).join('\n')}
<a class="big" href="/">Open the app</a>
<footer>Unofficial. No connection to the <a href="https://wger.de">wger</a> project, which was chosen because it's an open platform to build on. Not made by Ollee. <a href="https://github.com/kenblizzardcaron/forge-faces/blob/main/wger-unofficial.md">This guide on GitHub</a>.</footer>
</main>
</body>
</html>
`);
}
