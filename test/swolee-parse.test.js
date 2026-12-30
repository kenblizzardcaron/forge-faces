const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./swolee-helpers');

const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'swolee-lines.json'), 'utf8'));

test('parseLine matches every shared case', () => {
  const w = load([]);
  for (const c of cases) {
    assert.deepEqual(JSON.parse(JSON.stringify(w.ctx.parseLine(c.line))), c.want, c.line);
  }
});
