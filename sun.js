// Sun: today's sunrise and sunset, worked out on the watch from the location the phone last set.
// r is sunrise, S is sunset, like Ollee's own Sunrise/Sunset face. A swaps them, L turns on the light.
const subscribe = E_A_SHORT + E_L_SHORT + E_CLOCK_HOUR;
var settings = { light: 3 };
var DEG = Math.PI / 180, set = 0, lamp = -1, title = 0;

// An angle in degrees brought to -180 up to 180.
function turn(a) { return a - 360 * Math.round(a / 360); }
// Right-aligns v in n cells.
function pad(v, n) { return ('      ' + v).slice(-n); }
// Local midnight in days from noon UTC on 1 January 2000. The watch's Date holds local time, so the offset comes off.
function midnight() {
  return Math.floor(new Date().getTime() / 864e5) - 10957.5 - Ollee.tz_offset / 24;
}
// Minutes after local midnight when the sun's top edge meets the horizon, up 1 for sunset and -1 for sunrise; -1 if it doesn't.
// Starts at noon and steps to where the sun's hour angle is right; four steps settle it to the second.
function sunAt(up) {
  var lat = Ollee.latitude() * DEG, hour = 12, k, d, g, l, dec, c, angle;
  for (k = 0; k < 4; k++) {
    d = midnight() + hour / 24;
    g = (357.528 + 0.9856003 * d) * DEG;
    l = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
    dec = Math.asin(0.39777 * Math.sin(l));
    c = (-0.014544 - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
    if (!(c > -1 && c < 1)) return -1;
    angle = 280.4606 + 360.9856474 * d + Ollee.longitude() - Math.atan2(0.91748 * Math.sin(l), Math.cos(l)) / DEG;
    hour -= turn(angle - up * Math.acos(c) / DEG) / 15.041;
  }
  return (Math.round(hour * 60) + 1440) % 1440;
}
// Minutes after midnight in the clock face's own 12 or 24 hour format; dashes for -1.
function drawTime(m) {
  var h = Math.floor(m / 60), full = Ollee.clockFormat && Ollee.clockFormat() == 24;
  Ollee.drawMain(m < 0 ? '----  ' : pad(full ? ('0' + h).slice(-2) : (h + 11) % 12 + 1, 2) + ('0' + m % 60).slice(-2) + '  ');
  Ollee.drawColon(1);
  Ollee.drawPM(m >= 720 && !full);
  Ollee.drawHR(full && m >= 0);
}
// sync means the phone hasn't given the watch a location yet, as on Ollee's face.
function draw() {
  Ollee.clear();
  if (!Ollee.latitude() && !Ollee.longitude()) { Ollee.drawMain('sync  '); return; }
  Ollee.drawDay(set ? 'S' : 'r');
  drawTime(sunAt(set ? 1 : -1));
}
// The name shows first, since the watch can only label a face FA, FB or FC; any press or a moment ends it.
function enter() { set = 0; title = 1; Ollee.clear(); Ollee.drawMain('  SUn '); Ollee.setTimeout(start, 2000); }
function start() { if (title) { title = 0; draw(); } }
function a_short() {
  if (title) { start(); return; }
  set = !set;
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
