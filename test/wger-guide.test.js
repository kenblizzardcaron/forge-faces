const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./wger-helpers');
const CARDS = require('../tools/guide-cards');

const GUIDE = fs.readFileSync(path.join(__dirname, '../wger-unofficial.md'), 'utf8');
function play(w, k) {
  if (typeof k === 'number') w.advance(k * 1000);
  else if (k === 'K') { w.connect(true); w.rx('K' + w.ctx.done[0].i); }
  else if (k[0] === 'H') w.hold(k[1], k[1] === 'A' ? 1100 : 1600);
  else w.tap(k);
}
function at(card) {
  const w = load(card.lines.slice());
  card.keys.forEach((k) => play(w, k));
  return w;
}
for (const c of CARDS) {
  test(`guide card ${c.id}: the screen and every button do what the picture says`, () => {
    assert.match(at(c).main(), c.screen);
    for (const k of ['A', 'L', 'HA', 'HL']) {
      const w = at(c);
      play(w, k);
      assert.match(w.main(), c[k] ? c[k][1] : c.screen, `${k} ${c[k] ? c[k][0] : 'does nothing'}`);
    }
  });
}
test('the guide shows every card, and every picture in it exists with alt text', () => {
  for (const c of CARDS) assert.ok(GUIDE.includes(`docs/img/wger/${c.id}.png`), c.id);
  const imgs = GUIDE.match(/<img [^>]+>/g);
  for (const i of imgs) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', i.match(/src="([^"]+)"/)[1])), i);
    assert.match(i, /alt="[^"]{10,}"/);
  }
});
