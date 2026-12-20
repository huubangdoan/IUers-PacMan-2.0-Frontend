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

test('draws dots only on tile 0 (not special tiles) and falls back to direction/1.webp when frame is missing', () => {
  const dotRects = [];
  const drawnImages = [];
  const context = {
    fillStyle: '',
    save() {},
    restore() {},
    clearRect() {},
    drawImage(image) { drawnImages.push(image); },
    beginPath() {},
    arc() {},
    stroke() {},
    fillRect(x, y, w, h) { dotRects.push({ x, y, w, h }); },
    strokeRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0, 7, 1]], 32);
    renderer.initialize({}, new Set());
    // 1 background fallback + 1 wall fallback + 1 dot on tile 0 (none on tile 7 or 1)
    assert.equal(dotRects.length, 3);

    const fallbackSprite = { id: 'up-1' };
    renderer.draw({
      sprites: { 'up/1.webp': fallbackSprite },
      pacman: { direction: 'up', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [],
      timestamp: 240, // frame 3 -> missing, should fall back to up/1.webp
      activeFruitTypes: new Set(),
    });
    assert.equal(drawnImages.includes(fallbackSprite), true);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('draws epic aura, orbiting particles, and movement trail only for epic skins', () => {
  let arcs = 0;
  let fills = 0;
  const drawnImages = [];
  const context = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage(img) { drawnImages.push(img); },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arc() { arcs += 1; },
    stroke() {},
    fill() { fills += 1; },
    fillRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0, 0]], 32);
    const sprite = { id: 'thanos-1' };

    // Move across two positions with an epic skin -> 1 aura arc + 6 orbiting stone fills per draw, plus 1 trail image on 2nd draw
    renderer.draw({
      sprites: { 'right/1.webp': sprite },
      pacman: { direction: 'right', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [],
      timestamp: 100,
      playerSkinId: 'thanos',
    });
    assert.equal(arcs, 2); // 1 spawn intro ring + 1 aura ring
    assert.equal(fills, 6);
    assert.equal(drawnImages.filter((img) => img === sprite).length, 1);

    renderer.draw({
      sprites: { 'right/1.webp': sprite },
      pacman: { direction: 'right', getRenderPosition: () => ({ row: 0, col: 0.5 }) },
      ghosts: [],
      timestamp: 200,
      playerSkinId: 'thanos',
    });
    assert.equal(drawnImages.filter((img) => img === sprite).length, 3); // 1 on 1st draw + 1 trail + 1 main sprite
  } finally {
    globalThis.document = originalDocument;
  }
});

test('draws flame lightpoints instead of static dots when speedDoubleActive is true', () => {
  let fills = 0;
  const context = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    moveTo() {},
    quadraticCurveTo() {},
    arc() {},
    fill() { fills += 1; },
    fillRect() {},
    strokeRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const renderer = new GameRenderer({ getContext: () => context }, [[0, 0]], 32);
    renderer.initialize({}, new Set(['0:1'])); // only 0:0 is uncollected
    renderer.draw({
      sprites: {},
      pacman: { direction: 'right', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [],
      timestamp: 100,
      speedDoubleActive: true,
    });
    // 1 flame = 4 teardrop fills + 1 blue base fill = 5 fills
    assert.equal(fills, 5);

    // Eating (0, 0) removes its flame immediately
    renderer.collect(0, 0);
    fills = 0;
    renderer.draw({
      sprites: {},
      pacman: { direction: 'right', getRenderPosition: () => ({ row: 0, col: 0 }) },
      ghosts: [],
      timestamp: 150,
      speedDoubleActive: true,
    });
    assert.equal(fills, 0);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('selects distinct wall sprites per mapId', () => {
  const drawnWalls = [];
  const context = {
    save() {},
    restore() {},
    clearRect() {},
    drawImage(img) { drawnWalls.push(img); },
    fillRect() {},
    strokeRect() {},
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };

  try {
    const w1 = { id: 'gachmap1' };
    const w2 = { id: 'gachmap2' };
    const w3 = { id: 'gachmap3' };
    const sprites = {
      'Menu Graphics/gachmap1.webp': w1,
      'Menu Graphics/gachmap2.webp': w2,
      'Menu Graphics/gachmap3.webp': w3,
    };

    const renderer = new GameRenderer({ getContext: () => context }, [[1, 1]], 32);
    renderer.initialize(sprites, new Set(), { mapId: 'classic' });
    renderer.initialize(sprites, new Set(), { mapId: 'fog' });
    renderer.initialize(sprites, new Set(), { mapId: 'chaotiles' });
    renderer.initialize(sprites, new Set(), { mapId: 'mix' });

    assert.deepEqual(drawnWalls, [w1, w1, w2, w2, w3, w3, w1, w2]);
  } finally {
    globalThis.document = originalDocument;
  }
});
