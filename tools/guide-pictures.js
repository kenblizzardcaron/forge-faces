// Draws docs/img/wger/*.png from the real face in the emulator. Needs a site from tools/build-site.sh, Chromium and puppeteer-core:
// NODE_PATH=../wger-ollee/node_modules node tools/guide-pictures.js <siteDir>
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const puppeteer = require('puppeteer-core');
const { bank } = require('./wger-text');
const CARDS = require('./guide-cards');
const SITE = path.resolve(process.argv[2]), OUT = path.join(__dirname, '../docs/img/wger');
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const f = path.join(SITE, path.normalize(decodeURI(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

// Plays a card's keys with real presses and returns a picture of the watch.
async function watchPicture(browser, url, card) {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport({ width: 1100, height: 1000, deviceScaleFactor: 2 });
  await p.goto(`${url}/?face=wger-unofficial`, { waitUntil: 'load' });
  await wait(1);
  await p.evaluate((lines) => { for (let i = 0; i < 10; i++) { const e = document.getElementById(`databank-${i}`); e.value = lines[i] || ''; for (const n of ['input', 'change']) e.dispatchEvent(new Event(n, { bubbles: true })); } }, bank(card.lines));
  await p.click('#run-btn');
  await wait(3.2); // past the name screen
  const say = async (t) => { await p.$eval('#ble-input', (e) => { e.value = ''; }); await p.type('#ble-input', t); await p.click('#ble-send-btn'); await wait(0.3); };
  for (const k of card.keys) {
    if (typeof k === 'number') { await wait(k); continue; }
    if (k === 'K') { await say('G0'); await say('K' + (await p.$eval('#log', (e) => e.textContent)).match(/(\d{10}),\d/)[1]); continue; }
    const b = await (await p.$(`#btn-${k.slice(-1).toLowerCase()}`)).boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await p.mouse.down(); await wait(k[0] === 'H' ? 1.7 : 0.1); await p.mouse.up(); await wait(0.2);
  }
  const png = await (await p.$('#watchface')).screenshot({ encoding: 'base64' });
  await p.browserContext().close();
  return `data:image/png;base64,${png}`;
}

const CSS = `*{box-sizing:border-box;margin:0}body{background:#fff;font:600 27px/1.2 'Noto Sans Display','Noto Sans',sans-serif;color:#f4f5f2;width:760px}
.fig{width:760px;background:#15181a;border-radius:28px;padding:28px;margin-bottom:20px;position:relative}
h2{font-size:42px;font-weight:900;line-height:1.1}.sub{color:#b4bbb8;font-size:26px;margin:6px 0 20px}.row{display:flex;gap:26px;align-items:center}
.w{position:relative;width:330px;flex:none}.w img{width:100%;display:block;border-radius:26px}
.dot{position:absolute;width:46px;height:46px;border-radius:50%;border:7px solid}.dl{left:2px;top:104px}.da{right:2px;top:182px}.dm{left:2px;top:182px}
.acts{flex:1;display:grid;gap:16px}.act{border-radius:18px;padding:14px 18px;background:#22272a;border-left:12px solid}.off{opacity:.55}
.act b{display:block;font-size:22px;font-weight:900;letter-spacing:.04em}.act p{display:flex;gap:12px;margin-top:4px}.act i{font-style:normal;color:#b4bbb8;width:66px;flex:none;font-size:22px;padding-top:4px}
.big{font-weight:900}.L{border-color:#56b4ff}.A{border-color:#ff7b2f}.M{border-color:#9aa3a0}.act.L b{color:#56b4ff}.act.A b{color:#ff7b2f}.act.M b{color:#b4bbb8}
.strip{display:grid;grid-template-columns:1fr 1fr;gap:26px 24px}.strip .w{width:100%}.strip h3{font-size:30px;font-weight:900;margin-bottom:10px}.strip p{margin-top:10px;font-size:25px}.strip em{font-style:normal;color:#ff7b2f;font-weight:900}.strip .da{top:187px}
.lcd{position:relative;width:640px;height:350px;margin:84px auto 84px;overflow:hidden;border-radius:20px}.lcd img{position:absolute;width:1016px;left:-193px;top:-350px}
.tag{position:absolute;font-size:29px;font-weight:900;color:#ff7b2f;text-align:center}.tag:after{content:'';position:absolute;left:50%;width:5px;height:30px;background:#ff7b2f}.up:after{bottom:-36px}.dn:after{top:-36px}`;
const acts = (c, k) => {
  const line = (how, a) => (a ? `<p><i>${how}</i><span class="${how === 'Tap' ? 'big' : ''}">${a[0]}</span></p>` : '');
  const body = line('Tap', c[k]) + line('Hold', c['H' + k]);
  return `<div class="act ${k} ${body ? '' : 'off'}"><b>${k === 'L' ? 'LIGHT' : 'ALARM'}</b>${body || '<p>Nothing</p>'}</div>`;
};
const cardHtml = (c, img) => `<div class="fig" id="${c.id}"><h2>${c.title}</h2><p class="sub">${c.sub}</p><div class="row"><div class="w"><img src="${img}">${c.L || c.HL ? '<span class="dot L dl"></span>' : ''}<span class="dot A da"></span></div><div class="acts">${acts(c, 'L')}${acts(c, 'A')}</div></div></div>`;

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const img = {}, todo = CARDS.slice();
  const work = async () => { for (let c; (c = todo.shift());) img[c.id] = await watchPicture(browser, url, c); };
  await Promise.all([work(), work(), work()]);
  const step = (n, id, t, dot) => `<div><h3>${n}</h3><div class="w"><img src="${img[id]}">${dot ? '<span class="dot A da"></span>' : ''}</div><p>${t}</p></div>`;
  const html = `<meta charset="utf-8"><style>${CSS}</style>
<div class="fig" id="workout"><h2>One button. Whole workout.</h2><p class="sub">Tap ALARM. Work. Tap ALARM. Repeat.</p><div class="strip">
${step('1. Your exercise', 'start', 'Tap <em>ALARM</em> to start.', 1)}${step('2. Do the set', 'lift', 'Tap <em>ALARM</em> when it\'s done.', 1)}${step('3. Rest', 'rest', 'Wait for the beep. Back to 2.')}${step('4. Done', 'done', 'Sync your phone. It\'s logged.')}</div></div>
<div class="fig" id="buttons"><h2>The buttons</h2><p class="sub">Same place on every screen.</p><div class="row"><div class="w"><img src="${img.start}"><span class="dot L dl"></span><span class="dot M dm"></span><span class="dot A da"></span></div>
<div class="acts"><div class="act L"><b>LIGHT, top left</b><p>Pause</p></div><div class="act M"><b>MODE, bottom left</b><p>Other watch screens. Your workout keeps going.</p></div><div class="act A"><b>ALARM, bottom right</b><p class="big">Start. Set done.</p></div></div></div></div>
<div class="fig" id="screen"><h2>What the numbers mean</h2><div style="position:relative;display:flow-root"><span class="tag up" style="left:616px;top:10px;transform:translateX(-50%);white-space:nowrap">Set number</span><div class="lcd"><img src="${img.lift}"></div><span class="tag dn" style="left:218px;bottom:10px;transform:translateX(-50%)">Weight</span><span class="tag dn" style="left:605px;bottom:10px;transform:translateX(-50%)">Reps</span></div><p class="sub" style="margin:14px 0 0">Bodyweight? The weight is blank and you just see reps.</p></div>
${CARDS.map((c) => cardHtml(c, img[c.id])).join('')}`;
  const p = await browser.newPage();
  await p.setViewport({ width: 760, height: 1000, deviceScaleFactor: 1.5 });
  await p.setContent(html, { waitUntil: 'load' });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of ['workout', 'buttons', 'screen', ...CARDS.map((c) => c.id)]) await (await p.$(`#${id}`)).screenshot({ path: `${OUT}/${id}.png`, omitBackground: true });
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
