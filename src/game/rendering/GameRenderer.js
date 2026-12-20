import { normalizeVisibleFruits } from '../features/fruitCatalog.js';

const FRUIT_AURA_COLORS = {
  apple: '#f87171',
  chilli: '#fb923c',
  watermelon: '#38bdf8',
  durian: '#84cc16',
  kiwi: '#a3e635',
  dragonfruit: '#e879f9',
};

export default class GameRenderer {
  constructor(canvas, map, tileSize) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.map = map;
    this.tileSize = tileSize;
    canvas.width = map[0].length * tileSize;
    canvas.height = map.length * tileSize;
    this.specialTiles = map.flatMap((row, rowIndex) => row.flatMap((tile, col) => (
      tile >= 7 ? [{ row: rowIndex, col, tile }] : []
    )));
    this.backgroundCanvas = document.createElement('canvas');
    this.backgroundCanvas.width = canvas.width;
    this.backgroundCanvas.height = canvas.height;
    this.backgroundContext = this.backgroundCanvas.getContext('2d');
    this.dotsCanvas = document.createElement('canvas');
    this.dotsCanvas.width = canvas.width;
    this.dotsCanvas.height = canvas.height;
    this.dotsContext = this.dotsCanvas.getContext('2d');
    this.initialized = false;
    this.pickupEffects = [];
  }

  initialize(sprites, collected = new Set(), { dotsEnabled = true, fog = null } = {}) {
    const { map, tileSize, backgroundContext } = this;
    backgroundContext.clearRect(0, 0, this.backgroundCanvas.width, this.backgroundCanvas.height);

    const background = sprites['Menu Graphics/backGround1.webp']
  ?? sprites['Menu Graphics/backGround1.png']
  ?? sprites['other/Background.webp'];
    if (background) {
      backgroundContext.drawImage(background, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      backgroundContext.fillStyle = '#050816';
      backgroundContext.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    const wall = sprites['Menu Graphics/gachmap1.webp'];
    for (let row = 0; row < map.length; row += 1) {
      for (let col = 0; col < map[row].length; col += 1) {
        const tile = map[row][col];
        if (tile === 1 || tile === 2) {
          if (wall) {
            backgroundContext.drawImage(wall, col * tileSize, row * tileSize, tileSize, tileSize);
          } else {
            backgroundContext.fillStyle = tile === 2 ? '#1e3a8a' : '#2563eb';
            backgroundContext.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
          }
        }
      }
    }

    this.dotSprite = sprites['other/dot.webp'];
    this.dotsEnabled = dotsEnabled;
    this.fog = fog;
    this.initialized = true;
    this.syncCollected(collected);
  }

  syncCollected(collected) {
  if (!this.initialized) return;
  const { map, tileSize, dotsContext } = this;
  dotsContext.clearRect(0, 0, this.dotsCanvas.width, this.dotsCanvas.height);
  if (!this.dotsEnabled) return;

  const half = 2; // nửa cạnh: chấm 4x4px (to hơn thì đổi thành 2.5)
  dotsContext.fillStyle = '#ffffff';
  for (let row = 0; row < map.length; row += 1) {
    for (let col = 0; col < map[row].length; col += 1) {
      const tile = map[row][col];
      if (tile === 0 && !collected.has(`${row}:${col}`)) {
        const cx = col * tileSize + tileSize / 2;
        const cy = row * tileSize + tileSize / 2;
        dotsContext.fillRect(cx - half, cy - half, half * 2, half * 2);
      }
    }
  }
}

  collect(row, col) {
    if (!this.initialized) return;
    this.dotsContext.clearRect(col * this.tileSize, row * this.tileSize, this.tileSize, this.tileSize);
  }

  showFruitPickup(fruit, timestamp = globalThis.performance.now()) {
    if (!Number.isInteger(fruit?.row) || !Number.isInteger(fruit?.col)) return;
    this.pickupEffects.push({ row: fruit.row, col: fruit.col, startedAt: timestamp });
  }

  drawSpecialTiles(timestamp, sprites = {}) {
    const { context, tileSize } = this;
    const pulse = (Math.sin(timestamp / 200) + 1) / 2;

    for (const { row, col, tile } of this.specialTiles) {
      const x = col * tileSize;
      const y = row * tileSize;

      // Ưu tiên dùng ảnh trong assets/Chao Tiles
      const img = tile === 7 ? sprites['Chao Tiles/teleport.webp']
        : tile === 8 ? sprites['Chao Tiles/dead.webp']
        : sprites['Chao Tiles/wallHack.webp'];
      if (img) {
        context.save();
        context.globalAlpha = 0.85 + pulse * 0.15;
        context.drawImage(img, x, y, tileSize, tileSize);
        context.restore();
        continue;
      }
      
      context.save();

        if (tile === 7) {
          // Teleport Tile (Tím)
          context.fillStyle = `rgba(168, 85, 247, ${0.5 + pulse * 0.4})`;
          context.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
          context.strokeStyle = '#e9d5ff';
          context.lineWidth = 2;
          context.strokeRect(x + 4, y + 4, tileSize - 8, tileSize - 8);
        } else if (tile === 8) {
          // Trap Tile (Đỏ bẫy)
          context.fillStyle = `rgba(239, 68, 68, ${0.6 + pulse * 0.3})`;
          context.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);
          context.strokeStyle = '#fca5a5';
          context.strokeRect(x + 4, y + 4, tileSize - 8, tileSize - 8);
        } else if (tile === 9) {
          // Wall Pass Tile (Xanh ngọc)
          context.fillStyle = `rgba(6, 182, 212, ${0.5 + pulse * 0.4})`;
          context.beginPath();
          context.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2.8, 0, Math.PI * 2);
          context.fill();
          context.strokeStyle = '#cffafe';
          context.stroke();
        }
      context.restore();
    }
  }

  draw({
    sprites,
    pacman,
    ghosts,
    timestamp,
    fruits = [],
    activeFruitTypes = new Set(),
    wallPassTimeLeft = 0,
    randomEventFlash = false,
  }) {
    const { context, canvas, tileSize } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.backgroundCanvas, 0, 0);
    context.drawImage(this.dotsCanvas, 0, 0);

    this.drawSpecialTiles(timestamp, sprites);

    normalizeVisibleFruits(fruits, this.map).forEach((fruit) => {
      const sprite = sprites[`fruit/${fruit.fruitType}.webp`];
      if (!sprite) return;
      const inset = tileSize * 0.12;
      const centerX = (fruit.col + 0.5) * tileSize;
      const centerY = (fruit.row + 0.5) * tileSize;
      const pulse = 0.45 + 0.25 * Math.sin(timestamp / 230);
      context.save();
      context.beginPath();
      context.arc(centerX, centerY, tileSize * (0.38 + 0.04 * pulse), 0, Math.PI * 2);
      context.fillStyle = `rgba(255, 211, 38, ${0.10 + pulse * 0.13})`;
      context.fill();
      context.restore();
      context.drawImage(sprite, fruit.col * tileSize + inset,
        fruit.row * tileSize + inset, tileSize - inset * 2, tileSize - inset * 2);
    });
    this.drawPickupEffects(timestamp);

    const ghostsEdible = activeFruitTypes.has('apple');
    const ghostsFrozen = activeFruitTypes.has('watermelon');
    ghosts.forEach((ghost) => {
      const sprite = (ghostsEdible && sprites['ghosts/blue_ghost.webp'])
        || sprites[`ghosts/${ghost.type}.webp`];
      const position = ghost.getRenderPosition();
      const x = position.col * tileSize;
      const y = position.row * tileSize;
      if (sprite) {
        context.drawImage(sprite, x, y, tileSize, tileSize);
      }
      if (ghostsFrozen) {
        this.drawFrozenGhostOverlay(x, y, timestamp);
      }
    });

    const position = pacman.getRenderPosition();
    this.drawPacmanAura(position, activeFruitTypes, timestamp);
    const frame = 1 + (Math.floor(timestamp / 120) % 3);
    const sprite = activeFruitTypes.has('kiwi')
      ? sprites['ghosts/blinky.webp']
      : (sprites[`${pacman.direction}/${frame}.webp`]
        ?? sprites[`${pacman.direction}/1.webp`]
        ?? sprites['right/1.webp']);
    if (sprite) {
      context.drawImage(sprite, position.col * tileSize, position.row * tileSize, tileSize, tileSize);
    }

    // Vẽ đồng hồ đếm ngược Xuyên tường trên đầu Pac-Man
    if (wallPassTimeLeft > 0) {
      context.save();
      const textX = (position.col + 0.5) * tileSize;
      const textY = position.row * tileSize - 6;
      context.font = 'bold 13px sans-serif';
      context.fillStyle = '#06b6d4';
      context.textAlign = 'center';
      context.shadowColor = '#000';
      context.shadowBlur = 4;
      context.fillText(`${(wallPassTimeLeft / 1000).toFixed(1)}s`, textX, textY);
      context.restore();
    }
    if (randomEventFlash) {
      context.save();
      context.globalAlpha = 0.12 + (Math.sin(timestamp / 35) + 1) * 0.04;
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.restore();
    }
    if (this.fog) this.drawFog(position);
  }

  drawFrozenGhostOverlay(x, y, timestamp = 0) {
    const { context, tileSize } = this;
    const pulse = (Math.sin(timestamp / 220) + 1) / 2;
    const pad = 2;
    context.save();
    context.fillStyle = `rgba(125, 211, 252, ${0.35 + pulse * 0.15})`;
    context.fillRect(x + pad, y + pad, tileSize - pad * 2, tileSize - pad * 2);
    context.strokeStyle = '#e0f2fe';
    context.lineWidth = 2;
    context.strokeRect(x + pad, y + pad, tileSize - pad * 2, tileSize - pad * 2);
    context.fillStyle = 'rgba(255, 255, 255, 0.7)';
    context.fillRect(x + pad + 3, y + pad + 3, 5, 2);
    context.fillRect(x + pad + 3, y + pad + 3, 2, 5);
    context.restore();
  }

  drawPacmanAura(position, activeFruitTypes, timestamp = 0) {
    if (!activeFruitTypes || activeFruitTypes.size === 0) return;
    const { context, tileSize } = this;
    const centerX = (position.col + 0.5) * tileSize;
    const centerY = (position.row + 0.5) * tileSize;
    const pulse = (Math.sin(timestamp / 180) + 1) / 2;

    let index = 0;
    for (const fruitType of activeFruitTypes) {
      const color = FRUIT_AURA_COLORS[fruitType] ?? '#facc15';
      const radius = tileSize * (0.52 + pulse * 0.08 + index * 0.08);
      context.save();
      context.globalAlpha = 0.65 + pulse * 0.25;
      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.shadowColor = color;
      context.shadowBlur = 10;
      context.beginPath();
      context.arc(centerX, centerY, radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
      index += 1;
    }
  }

  drawPickupEffects(timestamp) {
    const lifetime = 600;
    this.pickupEffects = this.pickupEffects.filter((effect) => timestamp - effect.startedAt < lifetime);
    this.pickupEffects.forEach((effect) => {
      const progress = Math.max(0, (timestamp - effect.startedAt) / lifetime);
      const centerX = (effect.col + 0.5) * this.tileSize;
      const centerY = (effect.row + 0.5) * this.tileSize;
      this.context.save();
      this.context.globalAlpha = 1 - progress;
      this.context.strokeStyle = '#FFD43B';
      this.context.lineWidth = 2;
      this.context.beginPath();
      this.context.arc(centerX, centerY, this.tileSize * (0.18 + progress * 0.55), 0, Math.PI * 2);
      this.context.stroke();
      this.context.restore();
    });
  }

  drawFog(position) {
    const { context, canvas, tileSize } = this;
    const centerX = (position.col + 0.5) * tileSize;
    const centerY = (position.row + 0.5) * tileSize;

    context.save();
    context.fillStyle = 'rgba(0, 0, 0, 0.96)';
    context.beginPath();
    context.rect(0, 0, canvas.width, canvas.height);
    context.arc(centerX, centerY, this.fog.radius, 0, Math.PI * 2);
    context.fill('evenodd');
    context.restore();
  }
}
