const { test } = require('node:test');
const assert = require('node:assert/strict');
const { damage } = require('./lcd-helpers');

test('damage still flags letters that lose a bar', () => {
  for (const w of ['  dEAd', '  PULL', ' SQUAt', 'L     ']) assert.notDeepEqual(damage(w), [], w);
  for (const w of [' bEnCH', '977  5', '745  5', ' donE ', ' nE230', '   dAY']) assert.deepEqual(damage(w), [], w);
});
