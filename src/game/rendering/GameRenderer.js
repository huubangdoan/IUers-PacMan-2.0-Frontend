export default class GameRenderer {
  constructor(canvas, map, tileSize) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.map = map;
    this.tileSize = tileSize;
    canvas.width = map[0].length * tileSize;
    canvas.height = map.length * tileSize;
    this.backgroundCanvas = document.createElement('canvas');
    this.backgroundCanvas.width = canvas.width;
    this.backgroundCanvas.height = canvas.height;
    this.backgroundContext = this.backgroundCanvas.getContext('2d');
    this.dotsCanvas = document.createElement('canvas');
    this.dotsCanvas.width = canvas.width;
    this.dotsCanvas.height = canvas.height;
    this.dotsContext = this.dotsCanvas.getContext('2d');
    this.initialized = false;
  }

  initialize(sprites, collected = new Set(), { dotsEnabled = true,fog = null  } = {}) {
    const { map, tileSize, backgroundContext } = this;
    const background = sprites['other/Background.webp'];
    if (background) {
      backgroundContext.drawImage(background, 0, 0, this.canvas.width, this.canvas.height);
    }

    const wall = sprites['Menu Graphics/gachmap1.webp'];
    for (let row = 0; row < map.length; row += 1) {
      for (let col = 0; col < map[row].length; col += 1) {
        const tile = map[row][col];
        if ((tile === 1 || tile === 2) && wall) {
          backgroundContext.drawImage(wall, col * tileSize, row * tileSize, tileSize, tileSize);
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
    if (!this.dotSprite || !this.dotsEnabled) return;

    for (let row = 0; row < map.length; row += 1) {
      for (let col = 0; col < map[row].length; col += 1) {
        const tile = map[row][col];
        // Điểm ăn vẽ ở các ô đường (0) và các ô tính năng đặc biệt (7, 8, 9)
        if ((tile === 0 || tile >= 7) && !collected.has(`${row}:${col}`)) {
          dotsContext.drawImage(this.dotSprite, col * tileSize, row * tileSize, tileSize, tileSize);
      }
    }
    }
  }

  collect(row, col) {
    if (!this.initialized) return;
    this.dotsContext.clearRect(col * this.tileSize, row * this.tileSize, this.tileSize, this.tileSize);
  }

  drawSpecialTiles(timestamp) {
    const { context, map, tileSize } = this;
    const pulse = (Math.sin(timestamp / 200) + 1) / 2;

    for (let row = 0; row < map.length; row += 1) {
      for (let col = 0; col < map[row].length; col += 1) {
        const tile = map[row][col];
        if (tile < 7) continue;

        context.save();
        const x = col * tileSize;
        const y = row * tileSize;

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
  }

  draw({ sprites, pacman, ghosts, timestamp, wallPassTimeLeft = 0}) {
    const { context, canvas, tileSize } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.backgroundCanvas, 0, 0);
    context.drawImage(this.dotsCanvas, 0, 0);

    // Vẽ các ô tính năng đặc biệt (7, 8, 9)
    this.drawSpecialTiles(timestamp);

    ghosts.forEach((ghost) => {
      const sprite = sprites[`ghosts/${ghost.type}.webp`];
      const position = ghost.getRenderPosition();
      if (sprite) {
        context.drawImage(sprite, position.col * tileSize, position.row * tileSize, tileSize, tileSize);
      }
    });

    const position = pacman.getRenderPosition();
    const frame = 1 + (Math.floor(timestamp / 120) % 3);
    const sprite = sprites[`${pacman.direction}/${frame}.webp`];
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
      if (this.fog) this.drawFog(position);
  }
   // Phủ đen cả map, khoét một hình tròn quanh Pac-Man
  drawFog(position) {
    const { context, canvas, tileSize } = this;
    const centerX = (position.col + 0.5) * tileSize;
    const centerY = (position.row + 0.5) * tileSize;

    context.save();
    context.fillStyle = 'rgba(0, 0, 0, 0.96)';
    context.beginPath();
    context.rect(0, 0, canvas.width, canvas.height);                 // hình chữ nhật to
    context.arc(centerX, centerY, this.fog.radius, 0, Math.PI * 2);  // hình tròn nhỏ
    context.fill('evenodd');   // vùng chồng nhau bị loại ra => thành cái lỗ
    context.restore();
  }
}
