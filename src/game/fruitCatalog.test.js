import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFruitPickup } from './fruitCatalog.js';

test('normalizes confirmed fruit pickups for the game history', () => {
  const pickup = { id: 'fruit-1', type: 'chili' };

  assert.deepEqual(normalizeFruitPickup(pickup), {
    id: 'fruit-1',
    type: 'chili',
    fruitType: 'chilli',
  });
});

test('ignores malformed or unsupported fruit pickup events', () => {
  assert.equal(normalizeFruitPickup(null), null);
  assert.equal(normalizeFruitPickup({ fruitType: 'unknown' }), null);
});
