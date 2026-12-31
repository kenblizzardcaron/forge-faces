const { test } = require('node:test');
const assert = require('node:assert/strict');
const { damage } = require('./lcd-helpers');

test('the words the face shows keep every bar', () => {
  for (const w of [' bEnCH', ' dIPS ', ' nEHt ', ' End  ', '   bAr', '   dAY', ' nE230', ' donE ', ' FrEE ', 'no LOG', '  1 25']) {
    assert.deepEqual(damage(w), [], w);
  }
});
