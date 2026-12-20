import { normalizeVisibleFruits } from '../features/fruitCatalog.js';

const FRUIT_AURA_COLORS = {
  apple: '#f87171',
  chilli: '#fb923c',
  watermelon: '#38bdf8',
  durian: '#84cc16',
  kiwi: '#a3e635',
  dragonfruit: '#e879f9',
};

const EPIC_SKIN_CONFIG = {
  thanos: {
    primary: '#c084fc',
    secondary: '#facc15',
    stones: ['#ef4444', '#3b82f6', '#facc15', '#a855f7', '#22c55e', '#f97316'],
  },
  batman: {
    primary: '#94a3b8',
    secondary: '#7c3aed',
  },
  ironman: {
    primary: '#38bdf8',
    secondary: '#f97316',
  },
  joker: {
    primary: '#c026d3',
    secondary: '#4ade80',
  },
};

const COMMON_SKIN_COLORS = {
  black: '#94a3b8',
  blue: '#38bdf8',
  green: '#4ade80',
  grey: '#cbd5e1',
  orange: '#fb923c',
  pink: '#f472b6',
  purple: '#c084fc',
  red: '#f87171',
  white: '#f8fafc',
  bang: '#facc15',
  huubang: '#facc15',
  chau: '#f472b6',
  phuongchau: '#f472b6',
};

const RARE_SKIN_THEMES = {
  fire: 'fire',
  devil: 'fire',
  ice: 'ice',
  polarbear: 'ice',
  saiyan: 'saiyan',
  ghost: 'ghost',
  lgbt: 'lgbt',
  basketball: 'sport',
  volleyball: 'sport',
  tennis: 'sport',
  panda: 'nature',
  koala: 'nature',
  lime: 'nature',
  brownbear: 'nature',
  samurai: 'samurai',
};

const normalizeEpicSkinId = (skinId) => String(skinId ?? '')
  .toLowerCase()
  .replace(/pac\s*man/g, '')
  .replace(/[^a-z0-9]/g, '');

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
    this.epicTrail = [];
    this.uncollectedDots = [];
    this.epicSkillEffects = [];
    this.epicIntroStartedAt = null;
    this.dotSparkles = [];
    this.floatingTexts = [];
    this.fireworks = [];
  }

  initialize(sprites, collected = new Set(), { dotsEnabled = true, fog = null, mapId = 'classic' } = {}) {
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

    const wallByMap = {
      classic: sprites['Menu Graphics/gachmap1.webp'],
      fog: sprites['Menu Graphics/gachmap2.webp'],
      chaotiles: sprites['Menu Graphics/gachmap3.webp'],
    };
    const mixWalls = [
      sprites['Menu Graphics/gachmap1.webp'],
      sprites['Menu Graphics/gachmap2.webp'],
      sprites['Menu Graphics/gachmap3.webp'],
    ].filter(Boolean);
    const defaultWall = wallByMap[mapId] ?? sprites['Menu Graphics/gachmap1.webp'];

    for (let row = 0; row < map.length; row += 1) {
      for (let col = 0; col < map[row].length; col += 1) {
        const tile = map[row][col];
        if (tile === 1 || tile === 2) {
          const wall = mapId === 'mix' && mixWalls.length > 0
            ? mixWalls[(row + col) % mixWalls.length]
            : defaultWall;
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
  this.uncollectedDots = [];
  if (!this.dotsEnabled) return;

  const half = 2; // nửa cạnh: chấm 4x4px (to hơn thì đổi thành 2.5)
  dotsContext.fillStyle = '#ffffff';
  for (let row = 0; row < map.length; row += 1) {
    for (let col = 0; col < map[row].length; col += 1) {
      const tile = map[row][col];
      if (tile === 0 && !collected.has(`${row}:${col}`)) {
        this.uncollectedDots.push({ row, col });
        const cx = col * tileSize + tileSize / 2;
        const cy = row * tileSize + tileSize / 2;
        dotsContext.fillRect(cx - half, cy - half, half * 2, half * 2);
      }
    }
  }
}

  collect(row, col) {
    if (!this.initialized) return;
    this.uncollectedDots = this.uncollectedDots.filter(
      (dot) => dot.row !== row || dot.col !== col
    );
    this.dotsContext.clearRect(col * this.tileSize, row * this.tileSize, this.tileSize, this.tileSize);
  }

  showFloatingText(row, col, text, color = '#facc15', timestamp = globalThis.performance.now()) {
    if (!text) return;
    this.floatingTexts.push({ row, col, text, color, startedAt: timestamp });
  }

  showWinFireworks(timestamp = globalThis.performance.now()) {
    const colors = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#c084fc', '#fb923c'];
    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    for (let i = 0; i < 28; i += 1) {
      const angle = (i * Math.PI * 2) / 28;
      const speed = 70 + (i % 4) * 35;
      this.fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[i % colors.length],
        startedAt: timestamp,
      });
    }
  }

  showDotEatEffect(row, col, playerSkinId, timestamp = globalThis.performance.now()) {
    const config = EPIC_SKIN_CONFIG[normalizeEpicSkinId(playerSkinId)];
    if (!config) return;
    const colors = config.stones ?? [config.primary, config.secondary, config.primary];
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI * 2) / 3 + ((row + col) % 5) * 0.4;
      this.dotSparkles.push({
        row,
        col,
        angle,
        color: colors[i % colors.length],
        startedAt: timestamp,
      });
    }
  }

  showEpicSkillEffect({ abilityId, from, to = null, ghosts = [] }, timestamp = globalThis.performance.now()) {
    if (!abilityId || !from) return;
    this.epicSkillEffects.push({
      abilityId,
      from,
      to,
      ghosts,
      startedAt: timestamp,
    });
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
    speedDoubleActive = false,
    appleExpiringSoon = false,
    playerSkinId = null,
  }) {
    const { context, canvas, tileSize } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.backgroundCanvas, 0, 0);
    if (speedDoubleActive && this.dotsEnabled) {
      this.drawFlameDots(timestamp);
    } else {
      context.drawImage(this.dotsCanvas, 0, 0);
    }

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
    this.drawDotSparkles(timestamp);
    this.drawEpicSkillEffects(timestamp);

    const ghostsEdible = activeFruitTypes.has('apple');
    const ghostsFrozen = activeFruitTypes.has('watermelon');
    const showEdibleBlue = ghostsEdible && (!appleExpiringSoon || Math.floor(timestamp / 160) % 2 === 0);
    ghosts.forEach((ghost) => {
      const sprite = (showEdibleBlue && sprites['ghosts/blue_ghost.webp'])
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
    const frame = 1 + (Math.floor(timestamp / 120) % 3);
    const sprite = activeFruitTypes.has('kiwi')
      ? sprites['ghosts/blinky.webp']
      : (sprites[`${pacman.direction}/${frame}.webp`]
        ?? sprites[`${pacman.direction}/1.webp`]
        ?? sprites['right/1.webp']);
    const skinKey = normalizeEpicSkinId(playerSkinId);
    const isGhostRare = RARE_SKIN_THEMES[skinKey] === 'ghost';
    this.drawEpicSkinEffects(position, sprite, playerSkinId, timestamp);
    this.drawCommonOrRareSkinEffects(position, skinKey, timestamp);
    this.drawPacmanAura(position, activeFruitTypes, timestamp);
    if (sprite) {
      const bobY = isGhostRare ? Math.sin(timestamp / 180) * 2 : 0;
      context.save();
      if (isGhostRare) context.globalAlpha = 0.78;
      context.drawImage(sprite, position.col * tileSize, position.row * tileSize + bobY, tileSize, tileSize);
      context.restore();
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
    if (this.fog) this.drawFog(position, timestamp, playerSkinId);
    this.drawDangerVignette(position, ghosts, activeFruitTypes, timestamp);
    this.drawFloatingTexts(timestamp);
    this.drawFireworks(timestamp);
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

  drawFlameDots(timestamp = 0) {
    if (!this.uncollectedDots.length) return;
    const { context, tileSize } = this;
    const baseSize = Math.max(8, tileSize * 0.36);

    const drawTeardrop = (x, y, size, color) => {
      const r = size / 2;
      context.beginPath();
      context.moveTo(x, y - size * 0.72);
      context.quadraticCurveTo(x + r * 1.15, y - r * 0.15, x + r, y + r * 0.35);
      context.arc(x, y + r * 0.35, r, 0, Math.PI, false);
      context.quadraticCurveTo(x - r * 1.15, y - r * 0.15, x, y - size * 0.72);
      context.fillStyle = color;
      context.fill();
    };

    for (let i = 0; i < this.uncollectedDots.length; i += 1) {
      const { row, col } = this.uncollectedDots[i];
      const cx = (col + 0.5) * tileSize;
      const cy = (row + 0.5) * tileSize;
      const flicker = Math.sin(timestamp / 45 + col * 1.7 + row * 2.3);
      const scaleY = 0.94 + 0.1 * flicker;
      const tilt = 0.06 * Math.cos(timestamp / 55 + row * 1.9 + col);

      context.save();
      context.translate(cx, cy + baseSize * 0.12);
      context.rotate(tilt);
      context.scale(1, scaleY);

      context.shadowColor = 'rgba(255, 69, 0, 0.75)';
      context.shadowBlur = 8;
      drawTeardrop(0, 0, baseSize, '#ff4500');
      context.shadowBlur = 0;
      drawTeardrop(0, baseSize * 0.06, baseSize * 0.75, '#ffa500');
      drawTeardrop(0, baseSize * 0.12, baseSize * 0.55, '#ffd700');
      drawTeardrop(0, baseSize * 0.18, baseSize * 0.34, '#ffffff');

      context.beginPath();
      context.arc(0, baseSize * 0.28, Math.max(1.2, baseSize * 0.12), 0, Math.PI * 2);
      context.fillStyle = '#4169e1';
      context.fill();

      context.restore();
    }
  }

  drawEpicSkinEffects(position, sprite, playerSkinId, timestamp = 0) {
    const config = EPIC_SKIN_CONFIG[normalizeEpicSkinId(playerSkinId)];
    if (!config) {
      this.epicTrail = [];
      return;
    }

    const { context, tileSize } = this;
    const last = this.epicTrail[this.epicTrail.length - 1];
    const dist = last ? Math.hypot(position.row - last.row, position.col - last.col) : Infinity;

    if (dist > 1.5) {
      this.epicTrail = [{ row: position.row, col: position.col, sprite }];
    } else if (dist > 0.08) {
      this.epicTrail.push({ row: position.row, col: position.col, sprite });
      if (this.epicTrail.length > 5) this.epicTrail.shift();
    }

    if (sprite) {
      this.epicTrail.forEach((point, index) => {
        const pointDist = Math.hypot(position.row - point.row, position.col - point.col);
        if (pointDist < 0.05) return;
        context.save();
        context.globalAlpha = 0.08 + index * 0.045;
        context.drawImage(
          point.sprite ?? sprite,
          point.col * tileSize,
          point.row * tileSize,
          tileSize,
          tileSize
        );
        context.restore();
      });
    }

    const centerX = (position.col + 0.5) * tileSize;
    const centerY = (position.row + 0.5) * tileSize;
    const pulse = (Math.sin(timestamp / 200) + 1) / 2;

    if (this.epicIntroStartedAt === null) {
      this.epicIntroStartedAt = timestamp;
    }
    const introProgress = (timestamp - this.epicIntroStartedAt) / 1000;
    if (introProgress >= 0 && introProgress < 1) {
      context.save();
      context.globalAlpha = 1 - introProgress;
      context.strokeStyle = config.secondary;
      context.lineWidth = 2.5;
      context.shadowColor = config.secondary;
      context.shadowBlur = 14;
      context.beginPath();
      context.arc(
        centerX,
        centerY,
        tileSize * (0.35 + introProgress * 0.9),
        introProgress * Math.PI * 2,
        introProgress * Math.PI * 2 + Math.PI * 1.4
      );
      context.stroke();
      context.restore();
    }

    context.save();
    context.globalAlpha = 0.5 + pulse * 0.28;
    context.strokeStyle = config.primary;
    context.lineWidth = 2;
    context.shadowColor = config.primary;
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(centerX, centerY, tileSize * (0.48 + pulse * 0.06), 0, Math.PI * 2);
    context.stroke();
    context.restore();

    const skinKey = normalizeEpicSkinId(playerSkinId);
    const orbitRadius = tileSize * 0.62;
    const baseAngle = timestamp / 420;

    if (skinKey === 'thanos') {
      // 6 viên đá Vô cực hình kim cương xoay quanh Thanos
      const stones = config.stones;
      const size = Math.max(3, tileSize * 0.12);
      for (let i = 0; i < stones.length; i += 1) {
        const angle = baseAngle + (i * Math.PI * 2) / stones.length;
        const sx = centerX + Math.cos(angle) * orbitRadius;
        const sy = centerY + Math.sin(angle) * orbitRadius;
        context.save();
        context.fillStyle = stones[i];
        context.shadowColor = stones[i];
        context.shadowBlur = 10;
        context.beginPath();
        context.moveTo(sx, sy - size);
        context.lineTo(sx + size * 0.75, sy);
        context.lineTo(sx, sy + size);
        context.lineTo(sx - size * 0.75, sy);
        context.closePath();
        context.fill();
        context.restore();
      }
      return;
    }

    if (skinKey === 'batman') {
      // Mấy con dơi vỗ cánh bay xung quanh Bat-Man
      const batCount = 4;
      const wingSpan = Math.max(4.5, tileSize * 0.17);
      for (let i = 0; i < batCount; i += 1) {
        const angle = baseAngle * 1.15 + (i * Math.PI * 2) / batCount;
        const bob = Math.sin(timestamp / 130 + i * 1.8) * (tileSize * 0.06);
        const bx = centerX + Math.cos(angle) * (orbitRadius + bob);
        const by = centerY + Math.sin(angle) * (orbitRadius + bob);
        const flap = Math.sin(timestamp / 65 + i * 2.1) * (wingSpan * 0.55);

        context.save();
        context.translate(bx, by);
        context.rotate(angle + Math.PI / 2);
        context.fillStyle = '#0f172a';
        context.strokeStyle = '#c084fc';
        context.lineWidth = 1;
        context.shadowColor = '#7c3aed';
        context.shadowBlur = 6;
        context.beginPath();
        context.moveTo(0, -wingSpan * 0.25);
        context.quadraticCurveTo(wingSpan * 0.55, -wingSpan * 0.55 + flap, wingSpan, flap);
        context.quadraticCurveTo(wingSpan * 0.45, wingSpan * 0.25, 0, wingSpan * 0.35);
        context.quadraticCurveTo(-wingSpan * 0.45, wingSpan * 0.25, -wingSpan, flap);
        context.quadraticCurveTo(-wingSpan * 0.55, -wingSpan * 0.55 + flap, 0, -wingSpan * 0.25);
        context.closePath();
        context.fill();
        context.stroke();
        context.restore();
      }
      return;
    }

    if (skinKey === 'ironman') {
      // Tia điện xanh cyan giật xung quanh Iron-Man
      const boltCount = 4;
      const stepSeed = Math.floor(timestamp / 85);
      for (let i = 0; i < boltCount; i += 1) {
        const a0 = baseAngle + (i * Math.PI * 2) / boltCount + ((stepSeed + i) % 3) * 0.25;
        const a1 = a0 + 0.55;
        const rMid = orbitRadius * (0.85 + (((stepSeed * 7 + i * 3) % 5) * 0.08));
        const x0 = centerX + Math.cos(a0) * (tileSize * 0.46);
        const y0 = centerY + Math.sin(a0) * (tileSize * 0.46);
        const xm = centerX + Math.cos((a0 + a1) / 2) * rMid;
        const ym = centerY + Math.sin((a0 + a1) / 2) * rMid;
        const x1 = centerX + Math.cos(a1) * (tileSize * 0.5);
        const y1 = centerY + Math.sin(a1) * (tileSize * 0.5);

        context.save();
        context.strokeStyle = i % 2 === 0 ? '#38bdf8' : '#e0f2fe';
        context.lineWidth = 2;
        context.shadowColor = '#38bdf8';
        context.shadowBlur = 10;
        context.beginPath();
        context.moveTo(x0, y0);
        context.lineTo(xm, ym);
        context.lineTo(x1, y1);
        context.stroke();
        context.restore();
      }
      return;
    }

    if (skinKey === 'joker') {
      // Súng xoay quanh Joker
      const gunCount = 3;
      const s = Math.max(3, tileSize * 0.14);
      for (let i = 0; i < gunCount; i += 1) {
        const angle = baseAngle + (i * Math.PI * 2) / gunCount;
        const gx = centerX + Math.cos(angle) * orbitRadius;
        const gy = centerY + Math.sin(angle) * orbitRadius;

        context.save();
        context.translate(gx, gy);
        context.rotate(angle + Math.PI / 2);
        context.fillStyle = '#e2e8f0';
        context.shadowColor = '#c026d3';
        context.shadowBlur = 6;
        // Nòng súng
        context.fillRect(-s * 0.7, -s * 0.45, s * 1.45, s * 0.42);
        // Tay cầm
        context.fillStyle = '#a855f7';
        context.fillRect(-s * 0.65, -s * 0.05, s * 0.42, s * 0.7);
        // Tia lửa đầu nòng
        context.fillStyle = '#4ade80';
        context.beginPath();
        context.arc(s * 0.9, -s * 0.24, Math.max(1.5, s * 0.22), 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
    }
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

  drawDotSparkles(timestamp = 0) {
    const lifetime = 360;
    this.dotSparkles = this.dotSparkles.filter((s) => timestamp - s.startedAt < lifetime);
    if (this.dotSparkles.length === 0) return;

    const { context, tileSize } = this;
    for (const s of this.dotSparkles) {
      const p = Math.max(0, Math.min(1, (timestamp - s.startedAt) / lifetime));
      const dist = tileSize * (0.12 + p * 0.42);
      const sx = (s.col + 0.5) * tileSize + Math.cos(s.angle) * dist;
      const sy = (s.row + 0.5) * tileSize + Math.sin(s.angle) * dist;
      context.save();
      context.globalAlpha = 1 - p;
      context.fillStyle = s.color;
      context.beginPath();
      context.arc(sx, sy, Math.max(1.5, tileSize * 0.07 * (1 - p * 0.5)), 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  drawCommonOrRareSkinEffects(position, skinKey, timestamp = 0) {
    if (!skinKey || EPIC_SKIN_CONFIG[skinKey]) return;
    const { context, tileSize } = this;
    const cx = (position.col + 0.5) * tileSize;
    const cy = (position.row + 0.5) * tileSize;

    const commonColor = COMMON_SKIN_COLORS[skinKey];
    if (commonColor) {
      context.save();
      context.globalAlpha = 0.28;
      context.strokeStyle = commonColor;
      context.lineWidth = 1.8;
      context.beginPath();
      context.arc(cx, cy + tileSize * 0.08, tileSize * 0.42, 0, Math.PI * 2);
      context.stroke();
      context.restore();
      return;
    }

    const theme = RARE_SKIN_THEMES[skinKey];
    if (!theme) return;
    const baseAngle = timestamp / 380;

    if (theme === 'fire' || theme === 'ice' || theme === 'nature') {
      const colors = theme === 'fire'
        ? ['#ff4500', '#ffa500', '#facc15']
        : theme === 'ice'
          ? ['#e0f2fe', '#38bdf8', '#bae6fd']
          : ['#4ade80', '#a3e635', '#22c55e'];
      for (let i = 0; i < 3; i += 1) {
        const a = baseAngle + (i * Math.PI * 2) / 3;
        const rx = cx + Math.cos(a) * (tileSize * 0.52);
        const ry = cy + Math.sin(a) * (tileSize * 0.52);
        context.save();
        context.fillStyle = colors[i];
        context.globalAlpha = 0.85;
        context.beginPath();
        context.arc(rx, ry, Math.max(1.8, tileSize * 0.065), 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      return;
    }

    if (theme === 'saiyan') {
      const pulse = (Math.sin(timestamp / 130) + 1) / 2;
      context.save();
      context.globalAlpha = 0.45 + pulse * 0.35;
      context.strokeStyle = '#facc15';
      context.lineWidth = 2;
      context.shadowColor = '#fef08a';
      context.shadowBlur = 10;
      context.beginPath();
      context.arc(cx, cy, tileSize * (0.46 + pulse * 0.08), 0, Math.PI * 2);
      context.stroke();
      context.restore();
      return;
    }

    if (theme === 'lgbt') {
      const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      for (let i = 0; i < rainbow.length; i += 1) {
        const a = baseAngle + (i * Math.PI * 2) / rainbow.length;
        context.save();
        context.fillStyle = rainbow[i];
        context.beginPath();
        context.arc(cx + Math.cos(a) * tileSize * 0.52, cy + Math.sin(a) * tileSize * 0.52, 2, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      return;
    }

    if (theme === 'sport' || theme === 'samurai') {
      const color = theme === 'samurai' ? '#e2e8f0' : 'rgba(255, 255, 255, 0.7)';
      context.save();
      context.strokeStyle = color;
      context.lineWidth = 1.8;
      context.beginPath();
      context.arc(cx, cy, tileSize * 0.48, baseAngle, baseAngle + Math.PI * 0.75);
      context.stroke();
      context.restore();
    }
  }

  drawEpicSkillEffects(timestamp = 0) {
    const lifetime = 750;
    this.epicSkillEffects = this.epicSkillEffects.filter((e) => timestamp - e.startedAt < lifetime);
    if (this.epicSkillEffects.length === 0) return;

    const { context, tileSize } = this;
    for (const effect of this.epicSkillEffects) {
      const progress = Math.max(0, Math.min(1, (timestamp - effect.startedAt) / lifetime));
      const alpha = 1 - progress;
      const fx = (effect.from.col + 0.5) * tileSize;
      const fy = (effect.from.row + 0.5) * tileSize;

      context.save();
      context.globalAlpha = alpha;

      if (effect.abilityId === 'infinity_snap' || effect.abilityId === 'repulsor_blast') {
        const color = effect.abilityId === 'infinity_snap' ? '#c084fc' : '#38bdf8';
        const ringColor = effect.abilityId === 'infinity_snap' ? '#facc15' : '#f97316';
        context.strokeStyle = ringColor;
        context.lineWidth = 2.5;
        context.shadowColor = ringColor;
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(fx, fy, tileSize * (0.3 + progress * 1.4), 0, Math.PI * 2);
        context.stroke();

        if (effect.to) {
          const tx = (effect.to.col + 0.5) * tileSize;
          const ty = (effect.to.row + 0.5) * tileSize;
          context.strokeStyle = color;
          context.lineWidth = 3 * (1 - progress * 0.6);
          context.shadowColor = color;
          context.beginPath();
          context.moveTo(fx, fy);
          context.lineTo(tx, ty);
          context.stroke();
        }
      } else if (effect.abilityId === 'slow_ghosts') {
        context.strokeStyle = '#4ade80';
        context.lineWidth = 2.5;
        context.shadowColor = '#c026d3';
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(fx, fy, tileSize * (0.4 + progress * 1.6), 0, Math.PI * 2);
        context.stroke();

        context.font = 'bold 11px sans-serif';
        context.textAlign = 'center';
        context.fillStyle = '#4ade80';
        for (const g of effect.ghosts) {
          const gx = (g.col + 0.5) * tileSize;
          const gy = g.row * tileSize - progress * 14;
          context.fillText('HA! HA!', gx, gy);
        }
      }

      context.restore();
    }
  }

  drawDangerVignette(position, ghosts, activeFruitTypes, timestamp = 0) {
    if (!ghosts.length || activeFruitTypes.has('apple') || activeFruitTypes.has('kiwi') || activeFruitTypes.has('watermelon')) {
      return;
    }
    let minDist = Infinity;
    for (const ghost of ghosts) {
      const gp = ghost.getRenderPosition();
      const d = Math.hypot(position.row - gp.row, position.col - gp.col);
      if (d < minDist) minDist = d;
    }
    if (minDist <= 0.1 || minDist > 2.5) return;

    const { context, canvas } = this;
    const pulse = 0.28 + 0.24 * ((Math.sin(timestamp / 120) + 1) / 2);
    context.save();
    context.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    context.lineWidth = 10;
    context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    context.restore();
  }

  drawFloatingTexts(timestamp = 0) {
    const lifetime = 900;
    this.floatingTexts = this.floatingTexts.filter((item) => timestamp - item.startedAt < lifetime);
    if (this.floatingTexts.length === 0) return;

    const { context, tileSize } = this;
    context.save();
    context.font = 'bold 12px sans-serif';
    context.textAlign = 'center';
    for (const item of this.floatingTexts) {
      const p = Math.max(0, Math.min(1, (timestamp - item.startedAt) / lifetime));
      const x = (item.col + 0.5) * tileSize;
      const y = item.row * tileSize - p * 18;
      context.globalAlpha = 1 - p;
      context.fillStyle = item.color;
      context.shadowColor = '#000';
      context.shadowBlur = 4;
      context.fillText(item.text, x, y);
    }
    context.restore();
  }

  drawFireworks(timestamp = 0) {
    const lifetime = 1100;
    this.fireworks = this.fireworks.filter((p) => timestamp - p.startedAt < lifetime);
    if (this.fireworks.length === 0) return;

    const { context } = this;
    for (const p of this.fireworks) {
      const t = Math.max(0, (timestamp - p.startedAt) / 1000);
      const progress = t / (lifetime / 1000);
      const x = p.x + p.vx * t;
      const y = p.y + p.vy * t + 45 * t * t;
      context.save();
      context.globalAlpha = Math.max(0, 1 - progress);
      context.fillStyle = p.color;
      context.fillRect(x - 2, y - 2, 5, 5);
      context.restore();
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

  drawFog(position, timestamp = 0, playerSkinId = null) {
    const { context, canvas, tileSize } = this;
    const centerX = (position.col + 0.5) * tileSize;
    const centerY = (position.row + 0.5) * tileSize;

    context.save();
    context.fillStyle = 'rgba(0, 0, 0, 0.96)';
    context.beginPath();
    context.rect(0, 0, canvas.width, canvas.height);
    context.arc(centerX, centerY, this.fog.radius, 0, Math.PI * 2);
    context.fill('evenodd');
    if (normalizeEpicSkinId(playerSkinId) === 'batman') {
      const sweep = timestamp / 380;
      context.strokeStyle = 'rgba(192, 132, 252, 0.65)';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(centerX, centerY, this.fog.radius - 2, sweep, sweep + Math.PI * 0.45);
      context.stroke();
    }
    context.restore();
  }
}
