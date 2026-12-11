import assert from 'node:assert/strict';
import test from 'node:test';
import DotFeature from './DotFeature.js';

test('DotFeature scores floor tiles but ignores special tiles', () => {
  const game = {
    map: [[0, 7]],
    collected: new Set(),
    renderer: { collect() {} },
    score: 0,
    onScore() {},
  };
  const feature = new DotFeature();

  feature.onPlayerEnterCell(game, { row: 0, col: 0 });
  feature.onPlayerEnterCell(game, { row: 0, col: 1 });

  assert.deepEqual([...game.collected], ['0:0']);
  assert.equal(game.score, 10);
});
