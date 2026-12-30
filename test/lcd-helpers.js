const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The firmware's character table and per-position substitutions, from the emulator.
const lcd = {};
vm.createContext(lcd);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../upstream/js/lcdChars.js'), 'utf8') + ';this.seg=lcdSegmentsForPosition;', lcd);

// Main cells 0 and 2 (positions 4 and 6) show only a bar pair, so a lone top or bottom bar is lost there.
// Compare with the same character at plain position 5; a 7 has its own shape there and an L is always wrong.
function damage(main) {
  const text = ('      ' + main).slice(-6), bad = [];
  for (const i of [0, 2]) {
    const ch = text[i], s = lcd.seg(4 + i, ch), p = lcd.seg(5, ch);
    if ((ch !== '7' && ((p.a && !s.a) || (p.d && !s.d))) || ch === 'L') bad.push(`${ch} in cell ${i}`);
  }
  return bad;
}

module.exports = { damage };
