import { validateGameMode } from '../contracts/GameMode';

export const GAME_MODES = Object.freeze({
  classic: validateGameMode({
    id: 'classic',
    name: 'Classic',
    mapId: 'classic',
    enabledFeatures: ['dots'],
    rules: { pointsPerDot: 10, randomGhostMoveChance: 0.7 },
  }),
  compact: validateGameMode({
    id: 'compact',
    name: 'Compact Maze',
    mapId: 'compact',
    enabledFeatures: ['dots', 'playerSpeed'],
    rules: { pointsPerDot: 10, randomGhostMoveChance: 0.4 },
  }),

  fog: validateGameMode({
    id: 'fog',
    name: 'Fog Maze',
    mapId: 'fog',
    enabledFeatures: ['dots'],
    rules: { pointsPerDot: 10, randomGhostMoveChance: 0.1 },
  }),

  chaotiles: validateGameMode({
    id: 'chaotiles',
    name: 'Chao Tiles',
    mapId: 'chaotiles',
    enabledFeatures: ['dots'],
    rules: { pointsPerDot: 10, randomGhostMoveChance: 0.1 },
  }),

  mix: validateGameMode({
    id: 'mix',
    name: 'Map Mix',
    mapId: 'mix',
    enabledFeatures: ['dots'],
    rules: { pointsPerDot: 10, randomGhostMoveChance: 0.1 },
  }),
});


export const DEFAULT_GAME_MODE = GAME_MODES.classic;

export function getGameMode(modeId) {
  const mode = GAME_MODES[modeId];
  if (!mode) throw new Error(`Unknown game mode "${modeId}".`);
  return mode;
}
