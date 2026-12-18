import test from 'node:test';
import assert from 'node:assert/strict';
import PacmanPlayer from './PacmanPlayer.js';

test('keeps buffered turn direction until cleared or expired', () => {
  const player = new PacmanPlayer({ row: 1, col: 1 }, 5);
  const up = { row: -1, col: 0, name: 'up' };

  player.queueDirection(up, 1000);
  assert.deepEqual(player.getPendingDirection(1200), up);
  assert.deepEqual(player.getPendingDirection(1350), up);
  assert.equal(player.getPendingDirection(1351), null);

  player.queueDirection(up, 2000);
  player.clearPendingDirection();
  assert.equal(player.getPendingDirection(2050), null);
});

test('carries sub-frame overshoot across tile transitions', () => {
  const player = new PacmanPlayer({ row: 1, col: 1 }, 5);
  player.beginMove({ row: 0, col: 1, name: 'right' }, { row: 1, col: 2 });

  // 0.22s * 5 = 1.10 tiles -> completes tile with 0.02s (0.10 tile) overshoot
  assert.equal(player.advance(0.22), true);
  assert.deepEqual(player.getCell(), { row: 1, col: 2 });

  const overflow = player.takeOverflowSeconds();
  assert.ok(Math.abs(overflow - 0.02) < 1e-9);
  assert.equal(player.takeOverflowSeconds(), 0);

  player.beginMove({ row: -1, col: 0, name: 'up' }, { row: 0, col: 2 });
  assert.equal(player.advance(overflow), false);
  assert.ok(Math.abs(player.getRenderPosition().row - 0.9) < 1e-9);
});
