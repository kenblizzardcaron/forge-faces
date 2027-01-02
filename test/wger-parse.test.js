const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseLine } = require('../tools/wger-text');

const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'wger-lines.json'), 'utf8'));

test('the notation the tests are written in reads every shared case', () => {
  for (const c of cases) {
    assert.deepEqual(JSON.parse(JSON.stringify(parseLine(c.line))), c.want && { ...c.want, p: 3 }, c.line);
  }
  for (const [l, p] of [['PULL 5-1 /4', 4], ['PULL 5-1 /60', 60], ['PULL 5-1 /61', 3], ['PULL 5-1 /0', 3], ['PULL 5-1 /X', 3]]) assert.equal(parseLine(l).p, p, l);
});
