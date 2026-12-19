import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

async function loadPacmanGame() {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });
  const mod = await server.ssrLoadModule('/src/game/engine/PacmanGame.js');
  return { PacmanGame: mod.default, close: () => server.close() };
}

function createTestGame(PacmanGame) {
  const noopCtx = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage() {},
    beginPath() {},
    arc() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => noopCtx }),
  };

  try {
    const messages = [];
    const game = new PacmanGame({ getContext: () => noopCtx }, {
      tileSize: 32,
      socketUrl: 'ws://localhost:8080/ws/game',
      onMessage: (msg) => messages.push(msg),
    });
    return { game, messages };
  } finally {
    globalThis.document = originalDocument;
  }
}

test('durian grants a single-use non-stacking shield and kills a ghost only on collision', async () => {
  const { PacmanGame, close } = await loadPacmanGame();
  try {
    const { game } = createTestGame(PacmanGame);
    const ghost = game.ghosts[0];
    const spawn = game.mapDefinition.spawns.ghosts[0];
    const playerPos = game.player.getCell();

    // Place ghost near player (not colliding yet)
    ghost.row = playerPos.row;
    ghost.col = playerPos.col + 2;
    ghost.movement = null;

    // 1. Picking up durian activates 1 shield and does NOT teleport ghost away immediately
    game.applyConfirmedFruitPickup({ fruitId: 'f1', fruitType: 'durian' });
    assert.equal(game.durianShield, true);
    assert.equal(ghost.row, playerPos.row);
    assert.equal(ghost.col, playerPos.col + 2);

    // 2. Picking up a second durian does NOT stack
    game.applyConfirmedFruitPickup({ fruitId: 'f2', fruitType: 'durian' });
    assert.equal(game.durianShield, true);

    // 3. Ghost touches Pac-Man -> ghost is killed (sent to spawn), shield is consumed, no life lost
    let lostLifeCalls = 0;
    game.loseLife = () => { lostLifeCalls += 1; };
    ghost.row = playerPos.row;
    ghost.col = playerPos.col;

    game.checkGhostCollision();
    assert.equal(game.durianShield, false);
    assert.equal(ghost.row, spawn.row);
    assert.equal(ghost.col, spawn.col);
    assert.equal(lostLifeCalls, 0);

    // 4. Subsequent collision without shield loses a life
    ghost.row = playerPos.row;
    ghost.col = playerPos.col;
    game.checkGhostCollision();
    assert.equal(lostLifeCalls, 1);

    // 5. Apple takes priority over durianShield so the shield is preserved
    game.applyConfirmedFruitPickup({ fruitId: 'f3', fruitType: 'durian' });
    game.activeFruitTypes = new Set(['apple']);
    ghost.row = playerPos.row;
    ghost.col = playerPos.col;
    game.checkGhostCollision();
    assert.equal(game.durianShield, true);
    assert.equal(ghost.row, spawn.row);
    assert.equal(ghost.col, spawn.col);
  } finally {
    await close();
  }
});
