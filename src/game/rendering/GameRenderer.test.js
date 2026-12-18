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

test('draws blue_ghost.webp when ghosts are edible via apple effect', () => {
  const drawnImages = [];
  const context = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage(image) { drawnImages.push(image); },
    beginPath() {},
    arc() {},
    stroke() {},
    fillRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0]], 32);
    const blinky = { id: 'blinky' };
    const blueGhost = { id: 'blue_ghost' };
    const ghost = { type: 'blinky', getRenderPosition: () => ({ row: 0, col: 0 }) };
    const sprites = {
      'ghosts/blinky.webp': blinky,
      'ghosts/blue_ghost.webp': blueGhost,
    };

    renderer.draw({
      sprites,
      pacman: { direction: 'left', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [ghost],
      timestamp: 0,
      activeFruitTypes: new Set(['apple']),
    });
    assert.equal(drawnImages.includes(blueGhost), true);
    assert.equal(drawnImages.includes(blinky), false);

    drawnImages.length = 0;
    renderer.draw({
      sprites,
      pacman: { direction: 'left', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [ghost],
      timestamp: 0,
      activeFruitTypes: new Set(),
    });
    assert.equal(drawnImages.includes(blinky), true);
    assert.equal(drawnImages.includes(blueGhost), false);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('draws frozen ice skin on ghosts during watermelon and aura rings on pacman for active fruits', () => {
  const strokeColors = [];
  let strokeRects = 0;
  let fillRects = 0;
  let arcs = 0;
  const context = {
    strokeStyle: '',
    save() {},
    restore() {},
    clearRect() {},
    drawImage() {},
    beginPath() {},
    arc() { arcs += 1; },
    stroke() { strokeColors.push(this.strokeStyle); },
    fillRect() { fillRects += 1; },
    strokeRect() { strokeRects += 1; },
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0]], 32);
    const ghost = { type: 'blinky', getRenderPosition: () => ({ row: 0, col: 0 }) };
    const pacman = { direction: 'left', getRenderPosition: () => ({ row: 0, col: 0 }) };

    renderer.draw({
      sprites: { 'ghosts/blinky.webp': {}, 'left/1.webp': {} },
      pacman,
      ghosts: [ghost],
      timestamp: 0,
      activeFruitTypes: new Set(['watermelon', 'chilli']),
    });

    assert.equal(strokeRects, 1);
    assert.equal(fillRects, 3);
    assert.equal(arcs, 2);
    assert.deepEqual(strokeColors, ['#38bdf8', '#fb923c']);

    strokeRects = 0;
    fillRects = 0;
    arcs = 0;
    strokeColors.length = 0;

    renderer.draw({
      sprites: { 'ghosts/blinky.webp': {}, 'left/1.webp': {} },
      pacman,
      ghosts: [ghost],
      timestamp: 0,
      activeFruitTypes: new Set(),
    });

    assert.equal(strokeRects, 0);
    assert.equal(fillRects, 0);
    assert.equal(arcs, 0);
  } finally {
    globalThis.document = originalDocument;
  }
});
