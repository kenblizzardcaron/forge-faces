const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./wger-helpers');

const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'wger-lines.json'), 'utf8'));

test('parseLine matches every shared case', () => {
  const w = load([]);
  for (const c of cases) {
    assert.deepEqual(JSON.parse(JSON.stringify(w.ctx.parseLine(c.line))), c.want && { ...c.want, p: 3 }, c.line);
  }
  for (const [l, p] of [['PULL 5-1 /4', 4], ['PULL 5-1 /60', 60], ['PULL 5-1 /61', 3], ['PULL 5-1 /0', 3], ['PULL 5-1 /X', 3]]) assert.equal(w.ctx.parseLine(l).p, p, l);
});
