import test from 'node:test';
import assert from 'node:assert/strict';
import { getSkinSpriteMap } from './skinSprites.js';

test('maps backend skin IDs to local player direction sprites', () => {
  const files = {
    '../../assets/Gacha Skin/Common Skin/huu bang/Up/1.webp': '/bang-up.webp',
    '../../assets/Gacha Skin/Common Skin/huu bang/Up/2.webp': '/bang-up-2.webp',
    '../../assets/Gacha Skin/Epic Skin/Bat-Man PacMan/Right/1.webp': '/batman-right.webp',
  };

  assert.deepEqual(getSkinSpriteMap(files, 'bang'), {
    'up/1.webp': '/bang-up.webp',
    'up/2.webp': '/bang-up-2.webp',
    'up/3.webp': '/bang-up-2.webp',
  });
  assert.deepEqual(getSkinSpriteMap(files, 'batman'), {
    'right/1.webp': '/batman-right.webp',
  });
});

test('keeps short Ghost Pac-Man animations complete and ignores missing skins', () => {
  const files = {
    '../../assets/Gacha Skin/Rare Skin/Ghost Pacman/right/ghost-right1.png.webp': '/ghost-1.webp',
    '../../assets/Gacha Skin/Rare Skin/Ghost Pacman/right/ghost-right2.png.webp': '/ghost-2.webp',
  };

  assert.deepEqual(getSkinSpriteMap(files, 'ghost'), {
    'right/1.webp': '/ghost-1.webp',
    'right/2.webp': '/ghost-2.webp',
    'right/3.webp': '/ghost-2.webp',
  });
  assert.deepEqual(getSkinSpriteMap(files, 'not-in-catalog'), {});
});

test('uses the rare Brown Pac-Man assets instead of the common brown skin', () => {
  const files = {
    '../../assets/Gacha Skin/Common Skin/brown/right/1.webp': '/common-brown.webp',
    '../../assets/Gacha Skin/Rare Skin/Brown PacMan/right/1.webp': '/rare-brown.webp',
  };

  assert.deepEqual(getSkinSpriteMap(files, 'brown-bear'), {
    'right/1.webp': '/rare-brown.webp',
  });
});
