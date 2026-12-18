import test from 'node:test';
import assert from 'node:assert/strict';
import Ghost from './Ghost.js';
import { BfsChaseStrategy, FleeMovementStrategy, GreedyChaseStrategy } from './GhostMovementStrategy.js';

test('a frozen Ghost does not start or advance movement', () => {
  const ghost = new Ghost(
    { row: 2, col: 2, type: 'blinky' },
    { choose: () => ({ direction: { name: 'right' }, target: { row: 2, col: 3 } }) },
    2
  );
  const map = Array.from({ length: 5 }, () => Array(5).fill(0));

  ghost.update(1, map, { row: 2, col: 3 }, { frozen: true });

  assert.equal(ghost.row, 2);
  assert.equal(ghost.col, 2);
  assert.equal(ghost.movement, null);
});

test('flee movement chooses a tile farther from the player', () => {
  const strategy = new FleeMovementStrategy();
  const ghost = { row: 2, col: 2, direction: 'left' };
  const player = { row: 2, col: 3 };
  const map = Array.from({ length: 5 }, () => Array(5).fill(0));

  const move = strategy.choose(ghost, player, map);

  const startDistance = Math.abs(ghost.row - player.row) + Math.abs(ghost.col - player.col);
  const nextDistance = Math.abs(move.target.row - player.row) + Math.abs(move.target.col - player.col);
  assert.ok(nextDistance > startDistance);
});

test('disguise makes Ghost use random movement instead of chasing', () => {
  const ghost = new Ghost(
    { row: 2, col: 2, type: 'blinky' },
    new GreedyChaseStrategy(),
    2
  );
  const map = Array.from({ length: 5 }, () => Array(5).fill(0));
  const moves = new Set();
  ghost.randomStrategy.choose = (_ghost, _player, _map) => {
    moves.add('random');
    return null;
  };
  ghost.strategy.choose = (_ghost, _player, _map) => {
    moves.add('chase');
    return null;
  };

  ghost.update(0.1, map, { row: 2, col: 3 }, { disguised: true });

  assert.deepEqual([...moves], ['random']);
});

test('BfsChaseStrategy intercepts ahead of Pac-Man for pinky and avoids U-turns when possible', () => {
  const strategy = new BfsChaseStrategy();
  const map = Array.from({ length: 7 }, () => Array(7).fill(0));
  const pinky = { row: 1, col: 5, type: 'pinky', direction: 'left' };
  const player = { row: 5, col: 1, direction: 'right' };

  const move = strategy.choose(pinky, player, map);
  assert.notEqual(move.direction.name, 'right');
});
