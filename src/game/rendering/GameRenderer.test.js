import test from 'node:test';
import assert from 'node:assert/strict';
import GameRenderer from './GameRenderer.js';

test('draws cached special-tile positions without rescanning the map each frame', () => {
  let locked = false;
  const rows = [[0, 7], [8, 0]].map((row) => new Proxy(row, {
    get(target, key, receiver) {
      if (locked && /^\d+$/.test(String(key))) throw new Error('Map rescanned while drawing.');
      return Reflect.get(target, key, receiver);
    },
  }));
  const map = new Proxy(rows, {
    get(target, key, receiver) {
      if (locked && /^\d+$/.test(String(key))) throw new Error('Map rescanned while drawing.');
      return Reflect.get(target, key, receiver);
    },
  });
  const context = {
    save() {},
    restore() {},
    fillRect() {},
    strokeRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, map, 32);
    locked = true;
    assert.doesNotThrow(() => renderer.drawSpecialTiles(0));
  } finally {
    globalThis.document = originalDocument;
  }
});

test('draws a pickup ring and the random-event flash', () => {
  let arcs = 0;
  let fills = 0;
  const context = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage() {},
    beginPath() {},
    arc() { arcs += 1; },
    stroke() {},
    fillRect() { fills += 1; },
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0]], 32);
    renderer.showFruitPickup({ row: 0, col: 0, fruitType: 'apple' }, 1000);
    renderer.draw({
      sprites: {},
      pacman: { getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [],
      timestamp: 1200,
      fruits: [],
      activeFruitTypes: new Set(),
      randomEventFlash: true,
    });

    assert.equal(arcs, 1);
    assert.equal(fills, 1);
  } finally {
    globalThis.document = originalDocument;
  }
});
