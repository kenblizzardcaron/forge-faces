const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { loadSource } = require('../tools/harness');

// Espruino runs top-level code in order and does not hoist functions, so each
// face must load with every `function name(` turned into a var assignment.
for (const file of ['multitimer.js', 'repladder.js', 'fastzone.js', 'wger-unofficial.js', 'sun.js', 'moon.js']) {
  test(`${file} loads without function hoisting`, () => {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const code = src.replace(/^function (\w+)\(/gm, 'var $1 = function (');
    loadSource(code, { databank: [] });
  });
}
