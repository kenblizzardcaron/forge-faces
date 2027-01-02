const { test } = require('node:test');
const assert = require('node:assert/strict');
const { damage } = require('./lcd-helpers');

test('the words the face shows keep every bar', () => {
  for (const w of [' bEnCH', ' dIPS ', ' End  ', ' donE ', ' SAVEd', ' PAUSE', ' FrEE ', ' WGEr ', '  SUn ', ' MOOn ']) {
    assert.deepEqual(damage(w), [], w);
  }
});
