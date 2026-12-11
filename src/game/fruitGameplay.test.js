import test from 'node:test';
import assert from 'node:assert/strict';
import { getActiveFruitTypes, getFarthestOpenCell } from './fruitGameplay.js';

test('active fruit effects use server expiry and the measured clock offset', () => {
  const effects = [
    { fruitType: 'kiwi', expiresAt: new Date(5000).toISOString() },
    { fruitType: 'apple', expiresAt: new Date(2000).toISOString() },
  ];

  assert.deepEqual([...getActiveFruitTypes(effects, 3000, 1000)], ['kiwi']);
});

test('durian selects the walkable tile farthest from Pac-Man', () => {
  const map = [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 1, 1, 1],
    [1, 1, 1, 0, 1],
    [1, 1, 1, 1, 1],
  ];

  const destination = getFarthestOpenCell(map, { row: 1, col: 1 });

  assert.deepEqual(destination, { row: 3, col: 3 });
});

test('durian does not teleport a Ghost onto an occupied tile', () => {
  const map = [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1],
  ];

  const destination = getFarthestOpenCell(map, { row: 1, col: 1 }, [{ row: 3, col: 3 }]);

  assert.deepEqual(destination, { row: 2, col: 3 });
});
