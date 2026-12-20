import test from 'node:test';
import assert from 'node:assert/strict';
import { soundEngine } from './soundEngine.js';

test('soundEngine safely no-ops without AudioContext across SFX and map BGM', () => {
  assert.doesNotThrow(() => {
    soundEngine.playMapBgm('classic');
    soundEngine.playMapBgm('fog');
    soundEngine.playMapBgm('chaotiles');
    soundEngine.playMapBgm('mix');
    soundEngine.stopBgm();
    soundEngine.playDot();
    soundEngine.playFruit();
    soundEngine.playEatGhost();
    soundEngine.playSkill();
    soundEngine.playLoseLife();
    soundEngine.playWin();
    soundEngine.playLose();
  });
});
