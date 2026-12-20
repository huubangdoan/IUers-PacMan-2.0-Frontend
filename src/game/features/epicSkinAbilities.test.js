import test from 'node:test';
import assert from 'node:assert/strict';
import { findNearestGhost, getEpicSkinAbility, getSkinAbility } from './epicSkinAbilities.js';

test('resolves epic and rare skin abilities across normalized skin IDs', () => {
  assert.equal(getEpicSkinAbility('thanos')?.id, 'infinity_snap');
  assert.equal(getEpicSkinAbility('Iron-Man PacMan')?.id, 'repulsor_blast');
  assert.equal(getEpicSkinAbility('Bat-Man')?.fogMultiplier, 1.35);
  assert.equal(getEpicSkinAbility('joker')?.id, 'slow_ghosts');
  assert.equal(getEpicSkinAbility('joker')?.ghostSpeedMultiplier, 0.55);

  assert.equal(getSkinAbility('fire')?.id, 'speed_burst');
  assert.equal(getSkinAbility('ice')?.id, 'freeze_ghosts');
  assert.equal(getSkinAbility('polar-bear')?.id, 'freeze_ghosts');
  assert.equal(getSkinAbility('brown-bear')?.id, 'repel_ghosts');
  assert.equal(getSkinAbility('koala')?.fogMultiplier, 1.18);
  assert.equal(getSkinAbility('samurai')?.id, 'infinity_snap');
  assert.equal(getSkinAbility('Ghost Pacman')?.id, 'slow_ghosts');

  assert.equal(getSkinAbility('red'), null);
});

test('finds nearest ghost to player position', () => {
  const far = { getRenderPosition: () => ({ row: 10, col: 10 }) };
  const near = { getRenderPosition: () => ({ row: 2, col: 3 }) };
  const result = findNearestGhost({ row: 2, col: 1 }, [far, near]);

  assert.equal(result?.ghost, near);
  assert.equal(result?.distance, 2);
  assert.equal(findNearestGhost({ row: 0, col: 0 }, []), null);
});
