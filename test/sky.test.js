const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadFace } = require('../tools/harness');
const { days, phases } = require('./sky.json');

const DAY = 864e5, MINUTES = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
const at = (face, date, place, time = '12:00') => loadFace(`${face}.min.js`, { now: Date.parse(`${date}T${time}:00Z`), place });
// A face with its name screen over.
const open = (...a) => { const w = at(...a); w.advance(2000); return w; };
const DENVER = { lat: 39.739, lon: -104.99, tz: -7 };
// The minutes a screen shows, or -1 for dashes.
const shown = (w) => { assert.equal(w.colon, true); const m = w.main(); return m === '----  ' ? -1 : +m.slice(0, 2) * 60 + +m.slice(2, 4); };
const near = (got, want, most, what) => {
  if (!want.length) { assert.equal(got, -1, what); return; }
  const off = Math.min(...want.map((t) => { const d = Math.abs(MINUTES(t) - got); return Math.min(d, 1440 - d); }));
  assert.ok(got >= 0 && off <= most, `${what}: ${got}, want ${want}`);
};

test('sunrise and sunset are within a minute of the published times, in ten cities', () => {
  for (const [city, lat, lon, tz, date, sun] of days) {
    const w = open('sun', date, { lat, lon, tz, format: 24 });
    assert.equal(w.day(), ' r'); near(shown(w), sun[0], 1, `${city} ${date} sunrise`);
    w.tap('A'); assert.equal(w.day(), ' S'); near(shown(w), sun[1], 1, `${city} ${date} sunset`);
  }
});
test('moonrise, moonset and the lit part match the published ones', () => {
  for (const [city, lat, lon, tz, date, , moon, lit] of days) {
    const w = open('moon', date, { lat, lon, tz, format: 24 }); w.tap('A');
    assert.equal(w.day(), ' L'); assert.ok(Math.abs(+w.main() - lit) <= 2, `${city} ${date} ${w.main()} ${lit}`);
    w.tap('A'); assert.equal(w.day(), ' r'); near(shown(w), moon[0], 2, `${city} ${date} moonrise`);
    w.tap('A'); assert.equal(w.day(), ' S'); near(shown(w), moon[1], 2, `${city} ${date} moonset`);
    w.tap('A'); assert.equal(w.day(), ' P');
  }
});
test('new, full and the quarters show on their own day, the rest in between', () => {
  const on = {}, name = { 'New Moon': '   nEW', 'First Quarter': ' ) Fqu', 'Full Moon': '() FLL', 'Last Quarter': '(  Lqu' };
  for (const [d, p] of phases) on[new Date(Date.parse(`${d.replace(' ', 'T')}:00Z`) - 7 * 36e5).toISOString().slice(0, 10)] = name[p];
  let last = null; const next = { '   nEW': ' 1 CrH', ' ) Fqu': 'l) GbH', '() FLL': '(1 GbN', '(  Lqu': 'l  CrN' };
  for (let t = Date.parse(phases[0][0].slice(0, 10)); t < Date.parse('2027-12-20'); t += DAY) {
    const d = new Date(t).toISOString().slice(0, 10), m = open('moon', d, DENVER).main();
    if (on[d]) { assert.equal(m, on[d], d); last = m; } else if (last) assert.equal(m, next[last], d);
  }
});
test('south of the equator the moon is drawn the other way round', () => {
  assert.equal(open('moon', '2027-01-15', { ...DENVER, lat: -33.9 }).main(), '(  Fqu');
  assert.equal(open('moon', '2027-01-22', { ...DENVER, lat: -33.9 }).main(), '() FLL');
});
test('times follow the 12 or 24 hour clock', () => {
  const w = open('sun', '2027-01-01', DENVER); assert.equal(w.main(), ' 721  '); assert.equal(w.pm, false); assert.equal(w.hr, false);
  w.tap('A'); assert.equal(w.main(), ' 446  '); assert.equal(w.pm, true);
  w.place.format = 24; w.tap('A'); assert.equal(w.main(), '0721  '); assert.equal(w.hr, true); w.tap('A'); assert.equal(w.main(), '1646  '); assert.equal(w.pm, false);
});
for (const [face, name] of [['sun', '  SUn '], ['moon', ' MOOn ']]) {
  test(`${face} shows its name for two seconds, or until a press, each time it opens`, () => {
    const w = at(face, '2027-01-01', DENVER); assert.equal(w.main(), name); assert.equal(w.day(), '  ');
    w.advance(1900); assert.equal(w.main(), name); w.advance(100); assert.notEqual(w.main(), name); const first = w.main();
    w.tap('A'); assert.notEqual(w.main(), first);
    w.setActive(false); w.setActive(true); assert.equal(w.main(), name); w.tap('A'); assert.equal(w.main(), first); w.advance(5000); assert.equal(w.main(), first);
  });
  test(`${face}: L lights the screen for three seconds, and leaving turns it off`, () => {
    const w = open(face, '2027-01-01', DENVER), m = w.main(); w.tap('L'); assert.equal(w.led, true); assert.equal(w.main(), m);
    w.advance(2000); w.tap('L'); w.advance(2000); assert.equal(w.led, true); w.advance(1000); assert.equal(w.led, false);
    w.tap('L'); w.setActive(false); assert.equal(w.led, false);
  });
  test(`${face} asks for a sync when the phone has given no location`, () => {
    const w = open(face, '2027-01-01', { lat: 0, lon: 0, tz: -7 });
    if (face === 'moon') { assert.match(w.main(), /CrN$/); w.tap('A'); w.tap('A'); }
    assert.equal(w.main(), 'sync  '); w.place.lat = 39.7; w.place.lon = -105; w.setActive(false); w.setActive(true); w.advance(2000);
    if (face === 'moon') { w.tap('A'); w.tap('A'); }
    assert.ok(shown(w) >= 0);
  });
  test(`${face} moves on to the new day at midnight while it is open`, () => {
    const w = open(face, '2027-01-01', DENVER, '23:58'); w.tap('A'); if (face === 'moon') w.tap('A'); const was = w.main();
    w.advance(3 * 6e4); if (w.main() === was) w.hour(); assert.notEqual(w.main(), was);
  });
}
