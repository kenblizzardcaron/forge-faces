// Moon: today's phase, how much is lit, moonrise and moonset, worked out on the watch from the location the phone last set.
// P, L, r and S mark the screens, as on Ollee's own Moon mode. A goes to the next one, L turns on the light.
const subscribe = E_A_SHORT + E_L_SHORT + E_CLOCK_HOUR;
var settings = { light: 3 };
var DEG = Math.PI / 180, page = 0, lamp = -1, title = 0;
// Ollee's short names, new moon first, and the lit side drawn in two cells: a sliver, half, most, all.
var NAMES = ['nEW', 'CrH', 'Fqu', 'GbH', 'FLL', 'GbN', 'Lqu', 'CrN'];
var ICONS = ['  ', ' 1', ' )', 'l)', '()', '(1', '( ', 'l '];
// The rise and set last worked out, and the day and place they were for.
var times = [], timesFor = '';
// What height needs for that day: the moon's places, the horizon's height, the latitude's sine and cosine, and how far the sky has turned.
var spots = [], edge = 0, up = 0, level = 0, turned = 0;

function sin(a) { return Math.sin(a * DEG); }
function cos(a) { return Math.cos(a * DEG); }
function pad(v, n) { return ('      ' + v).slice(-n); }
// Local midnight in days from noon UTC on 1 January 2000. The watch's Date holds local time, so the offset comes off.
function midnight() {
  return Math.floor(new Date().getTime() / 864e5) - 10957.5 - Ollee.tz_offset / 24;
}
// The moon's longitude at day d, good to a third of a degree (Astronomical Almanac low-precision series).
function moonLong(d) {
  return 218.32 + 13.17639648 * d + 6.29 * sin(135 + 13.06499295 * d) - 1.27 * sin(259.3 - 11.3164369 * d)
    + 0.66 * sin(235.7 + 24.38142971 * d) + 0.21 * sin(269.9 + 26.1298629 * d)
    - 0.19 * sin(357.5 + 0.98560027 * d) - 0.11 * sin(186.5 + 26.45869 * d);
}
// How far the moon is ahead of the sun, 0 up to 360: 0 is new, 90 first quarter, 180 full.
function ahead(d) {
  var g = 357.528 + 0.9856003 * d, a = moonLong(d) - 280.46 - 0.9856474 * d - 1.915 * sin(g) - 0.02 * sin(2 * g);
  return a - 360 * Math.floor(a / 360);
}
// Today's phase, 0 to 7. New, full and the quarters get the one day they fall on, as calendars have it.
function phase() {
  var a = ahead(midnight()), q = Math.floor(a / 90);
  return Math.floor(ahead(midnight() + 1) / 90) != q ? (q + 1) % 4 * 2 : q * 2 + 1;
}
// Where the moon is at day d: its direction in the sky's own frame, then its parallax.
function place(d) {
  var l = moonLong(d), b = 5.13 * sin(93.3 + 13.22935 * d) + 0.28 * sin(228.2 + 26.29434333 * d) - 0.28 * sin(318.3 + 0.16435729 * d) - 0.17 * sin(217.6 - 11.15214812 * d);
  var y = cos(b) * sin(l), z = sin(b);
  return [cos(b) * cos(l), 0.91748 * y - 0.39777 * z, 0.39777 * y + 0.91748 * z, 0.9508 + 0.0518 * cos(135 + 13.06499295 * d) + 0.0095 * cos(259.3 - 11.3164369 * d) + 0.0078 * cos(235.7 + 24.38142971 * d)];
}
// One part of the moon's place, hour hours after midnight, drawn between spots: midnight, noon and midnight.
function part(i, hour) {
  var u = hour / 12 - 1, a = spots[0][i], b = spots[1][i], c = spots[2][i];
  return b + u * (c - a) / 2 + u * u * (a + c - 2 * b) / 2;
}
// Above 0 when the moon's top edge is over the horizon.
function height(hour) {
  var st = turned + 15.0410686 * hour;
  return up * part(2, hour) + level * (part(0, hour) * cos(st) + part(1, hour) * sin(st)) - edge;
}
// Fills times with the minutes after midnight of today's moonrise and moonset; -1 when there isn't one, as happens about once a month.
// Only three full sums: one for every hour would freeze the watch.
function find() {
  var d = midnight(), lat = Ollee.latitude(), key = [d, lat, Ollee.longitude()].join(), h, k, a, b, lo, hi, x, y, fa, fb;
  if (key == timesFor) return;
  spots = [place(d), place(d + 0.5), place(d + 1)];
  edge = sin(0.7275 * spots[1][3] - 0.5667);
  up = sin(lat);
  level = cos(lat);
  turned = 280.4606 + 360.9856474 * d + Ollee.longitude();
  times = [-1, -1];
  a = height(0);
  for (h = 1; h <= 24; h++) {
    b = height(h);
    if (a < 0 != b < 0) {
      for (k = 0, lo = h - 1, hi = h, fa = a, fb = b; k < 3; k++) {
        x = lo + (hi - lo) * fa / (fa - fb);
        y = height(x);
        if (y < 0 == a < 0) { lo = x; fa = y; } else { hi = x; fb = y; }
      }
      times[a < 0 ? 0 : 1] = Math.min(1439, Math.round(x * 60));
    }
    a = b;
  }
  timesFor = key;
}
// Minutes after midnight in the clock face's own 12 or 24 hour format; dashes for -1.
function drawTime(m) {
  var h = Math.floor(m / 60), full = Ollee.clockFormat && Ollee.clockFormat() == 24;
  Ollee.drawMain(m < 0 ? '----  ' : pad(full ? ('0' + h).slice(-2) : (h + 11) % 12 + 1, 2) + ('0' + m % 60).slice(-2) + '  ');
  Ollee.drawColon(1);
  Ollee.drawPM(m >= 720 && !full);
  Ollee.drawHR(full && m >= 0);
}
// Phase and light need only the date. Rise and set need a location too: sync means the phone hasn't given one yet.
function draw() {
  var p;
  Ollee.clear();
  Ollee.drawDay('PLrS'.charAt(page));
  if (!page) {
    p = phase();
    // South of the equator the moon fills from the left.
    Ollee.drawMain(ICONS[Ollee.latitude() < 0 ? (8 - p) % 8 : p] + ' ' + NAMES[p]);
  } else if (page == 1) {
    p = midnight() + new Date().getTime() % 864e5 / 864e5;
    Ollee.drawMain(pad(Math.round(50 - 50 * cos(ahead(p))), 4) + '  ');
  } else if (!Ollee.latitude() && !Ollee.longitude()) Ollee.drawMain('sync  ');
  else { find(); drawTime(times[page - 2]); }
}
// The name shows first, since the watch can only label a face FA, FB or FC; any press or a moment ends it.
function enter() { page = 0; title = 1; Ollee.clear(); Ollee.drawMain(' MOOn '); Ollee.setTimeout(start, 2000); }
function start() { if (title) { title = 0; draw(); } }
function a_short() {
  if (title) { start(); return; }
  page = (page + 1) % 4;
  draw();
}
function clock_hour() { if (!title) draw(); }
function l_short() {
  if (lamp >= 0) Ollee.clearTimeout(lamp);
  Ollee.led_on();
  lamp = Ollee.setTimeout(dark, settings.light * 1000);
}
function dark() { lamp = -1; Ollee.led_off(); }
function exit() { dark(); }
