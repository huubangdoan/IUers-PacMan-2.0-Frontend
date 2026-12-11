import { loadSprites } from '../assets/sprites';
import { validateGameMode } from '../contracts/GameMode';
import { validateMapDefinition } from '../contracts/MapDefinition';
import { getMapDefinition } from '../data/maps';
import { DEFAULT_GAME_MODE, getGameMode } from '../data/modes';
import FeatureManager from '../features/FeatureManager';
import { normalizeVisibleFruits } from '../fruitCatalog';
import { getAuthoritativeFinishMessage, normalizeServerEffects } from '../fruitEffectsState';
import { loadFruitSprites } from '../fruitSprites';
import GameRenderer from '../rendering/GameRenderer';
import EntityFactory from './EntityFactory';
import GameSocket from './GameSocket';
import GameStateMachine from './GameStateMachine';
import KeyboardController from './KeyboardController';
import { getNeighbor, isOpenTile } from './directions';
const BACKEND_SUPPORTS_EVENTS = false; // đổi thành true khi backend hỗ trợ LIFE_LOST và TELEPORT
const RESPAWN_CELL = { row: 1, col: 1 };


export default class PacmanGame {
  constructor(canvas, {
    tileSize = 32,
    socketUrl,
    mapDefinition,
    gameMode = DEFAULT_GAME_MODE,
    onConnection,
    onConnected,
    onScore,
    onBestScore,
    onMessage,
    onSaved,
    onSaveFailed,
    onFruitEffects,
    onGameResult,
    onLives,
    onGameOver,
    
    
  }) {
    const requestedMode = validateGameMode(typeof gameMode === 'string' ? getGameMode(gameMode) : gameMode);
    this.gameMode = getGameMode(requestedMode.id);
    if (JSON.stringify(requestedMode) !== JSON.stringify(this.gameMode)) {
      throw new Error(`Game mode "${requestedMode.id}" must match the registered server mode.`);
    }
    const registeredMap = getMapDefinition(this.gameMode.mapId);
    const requestedMap = validateMapDefinition(mapDefinition ?? registeredMap);
    if (JSON.stringify(requestedMap) !== JSON.stringify(registeredMap)) {
      throw new Error(`Map "${requestedMap.id}" must match the registered server map.`);
    }
    this.mapDefinition = registeredMap;
    this.map = this.mapDefinition.grid;
    this.features = new FeatureManager(this.mapDefinition, this.gameMode);
    this.renderer = new GameRenderer(canvas, this.map, tileSize);
    this.entityFactory = new EntityFactory({ randomGhostMoveChance: this.gameMode.rules.randomGhostMoveChance });
    this.player = this.entityFactory.createPlayer(this.mapDefinition.spawns.player);
    this.ghosts = this.entityFactory.createGhosts(this.mapDefinition.spawns.ghosts);
    this.socket = new GameSocket(socketUrl);
    this.stateMachine = new GameStateMachine();
    this.onConnection = onConnection;
    this.onConnected = onConnected;
    this.onScore = onScore;
    this.onBestScore = onBestScore;
    this.onMessage = onMessage;
    this.onSaved = onSaved;
    this.onSaveFailed = onSaveFailed;
    this.onFruitEffects = onFruitEffects;
    this.onGameResult = onGameResult;
    this.fruits = [];
    this.collected = new Set();
    this.score = 0;
    this.sequence = 0;
    this.lastAcknowledgedSequence = 0;
    this.disposed = false;
    this.sprites = null;
    this.lastFrameTime = 0;
    this.animationFrame = null;
    this.keyboard = new KeyboardController((command) => (
      this.stateMachine.handleCommand(this, command)
    ));
    this.handleSocketMessage = this.handleSocketMessage.bind(this);
    this.unsubscribers = [];
    this.wallPassTimeout = null;
    this.wallPassEndTime = 0;
    this.lives = 3;
    this.invulnerableUntil = 0;
    this.onLives = onLives; // thêm onLives vào tham số constructor để HUD hiển thị
    this.onGameOver = onGameOver;
    this.lives = 3;
    this.invulnerableUntil = 0;
    this.totalDots = this.map.flat().filter((t) => t === 0 || t >= 7).length; // gồm cả ô 8
    this.respawnSequence = 0;
this.ignoreServerCorrections = false;
  }

  async start() {
    this.keyboard.start();
    this.unsubscribers = [
      this.socket.on('message', this.handleSocketMessage),
      this.socket.on('error', (error) => {
        this.stateMachine.handleMessage(this, { type: 'ERROR', message: error.message });
      }),
      this.socket.on('close', () => this.stateMachine.handleClose(this)),
    ];

    try {
      const [sprites, fruitSprites] = await Promise.all([loadSprites(), loadFruitSprites()]);
      this.sprites = { ...sprites, ...fruitSprites };
      if (this.disposed) return;
      this.renderer.initialize(this.sprites, this.collected, {
        dotsEnabled: this.features.hasEnabled('dots'),
        fog: this.mapDefinition.fog ?? null,
      });
      this.features.initialize(this);
      this.connect();
      this.frame = this.frame.bind(this);
      this.animationFrame = window.requestAnimationFrame(this.frame);
    } catch (error) {
      console.error('Không tải được sprite game:', error);
      this.setConnection('Không tải được hình ảnh game.');
    }
  }

  connect() {
    const token = localStorage.getItem('token');
    if (!token) {
      this.setConnection('Phiên đăng nhập không hợp lệ. Hãy đăng nhập lại.');
      return;
    }
    this.socket.connect(token, { mapId: this.mapDefinition.id, modeId: this.gameMode.id });
  }

  queueMove(direction) {
    this.player.queueDirection(direction);
    if (!this.player.movement) this.startNextPlayerMove();
  }

  startNextPlayerMove(continueCurrent = false) {
    if (this.stateMachine.state.name !== 'playing' || this.player.movement) return false;

    const buffered = this.player.takePendingDirection();
    if (buffered && this.tryStartPlayerMove(buffered)) return true;
    if (!continueCurrent) return false;

    const currentDirection = this.getDirectionByName(this.player.direction);
    return currentDirection ? this.tryStartPlayerMove(currentDirection) : false;
  }

  tryStartPlayerMove(direction) {
    const target = getNeighbor(this.player.getCell(), direction);
    const targetTile = this.map[target.row]?.[target.col];

    if (targetTile === 2 || targetTile === undefined) return false;

    const canMove = this.player.canPassWall
      ? targetTile !== 2
      : (isOpenTile(this.map, target.row, target.col) || targetTile >= 7);

    if (!canMove) return false;

    this.player.beginMove(direction, target);
    this.sequence += 1;
    this.socket.sendMove({
      sequence: this.sequence,
      direction: direction.name,
      row: target.row,
      col: target.col,
      timestamp: Date.now(),
    });
    return true;
  }

  getDirectionByName(name) {
    const row = name === 'up' ? -1 : name === 'down' ? 1 : 0;
    const col = name === 'left' ? -1 : name === 'right' ? 1 : 0;
    return { row, col, name };
  }

  frame(timestamp) {
    if (this.disposed || !this.sprites) return;
    const deltaSeconds = this.lastFrameTime
      ? Math.min((timestamp - this.lastFrameTime) / 1000, 0.05)
      : 0;
    this.lastFrameTime = timestamp;
    this.stateMachine.update(this, deltaSeconds);
    this.features.update(this, deltaSeconds);

    const wallPassTimeLeft = Math.max(0, this.wallPassEndTime - Date.now());

    this.renderer.draw({
      sprites: this.sprites,
      pacman: this.player,
      ghosts: this.ghosts,
      timestamp,
      fruits: this.fruits,
      wallPassTimeLeft,
    });
    this.animationFrame = window.requestAnimationFrame(this.frame);
  }

  advancePlayer(deltaSeconds) {
    if (!this.player.movement) this.startNextPlayerMove();
    if (!this.player.movement || !this.player.advance(deltaSeconds)) return;

    const currentCell = this.player.getCell();
    
    this.features.onPlayerEnterCell(this, currentCell);
    if (this.collected.size >= this.totalDots) {
      this.onMessage?.('YOU WIN!');
this.onGameOver?.('win');
this.finish();
return;
}
    this.handleSpecialTiles(currentCell);
    this.startNextPlayerMove(true);
  }

  handleSpecialTiles(cell) {
    const tileType = this.map[cell.row]?.[cell.col];
    if (tileType === 7) {
      // Teleport: Dịch chuyển tới 1 ô đường ngẫu nhiên
      const emptyCells = [];
      for (let r = 0; r < this.map.length; r += 1) {
        for (let c = 0; c < this.map[r].length; c += 1) {
          if (this.map[r][c] === 0) emptyCells.push({ row: r, col: c });
        }
      }
      if (emptyCells.length > 0) {
        const randomTarget = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        this.player.correctPosition(randomTarget.row, randomTarget.col);
        if (BACKEND_SUPPORTS_EVENTS) {
         this.sequence += 1;
        this.socket.sendEvent({
          type: 'TELEPORT',
          sequence: this.sequence,
          from: { row: cell.row, col: cell.col },
          row: target.row,
          col: target.col,
          timestamp: Date.now(),
        });}
        this.onMessage?.('Dịch chuyển ngẫu nhiên!');
      }
    } else if (tileType === 8) {
      // Trap Tile: Sập bẫy
      if (Date.now() >= this.invulnerableUntil) this.loseLife('trap', 'Bạn đã sập bẫy!');
    } else if (tileType === 9) {
      // Wall Pass Tile: Xuyên tường trong 850ms
      this.player.canPassWall = true;
      this.wallPassEndTime = Date.now() + 850;
      this.onMessage?.('Kích hoạt đi xuyên tường!');
      if (this.wallPassTimeout) clearTimeout(this.wallPassTimeout);
      this.wallPassTimeout = setTimeout(() => {
        this.player.canPassWall = false;
        this.wallPassEndTime = 0;
      }, 850);
    }
  }

  updateGhosts(deltaSeconds) {
    this.ghosts.forEach((ghost) => ghost.update(deltaSeconds, this.map, this.player.getCell()));
  }

  handleSocketMessage(message) {
    this.stateMachine.handleMessage(this, message);
  }

  acceptFruitSnapshot(message) {
    // JSON keys below are a proposed contract: coordinate with Backend.
    if (Array.isArray(message.fruits)) {
      this.fruits = normalizeVisibleFruits(message.fruits, this.map);
    }
    const effects = normalizeServerEffects(message);
    if (effects !== null) this.onFruitEffects?.(effects);
  }

  acceptReady(message) {
    this.fruits = [];
    this.onFruitEffects?.([]);
    this.acceptFruitSnapshot(message);
    this.player.correctPosition(message.row, message.col);
    this.syncCollected(message.collected);
    this.sequence = message.sequence || 0;
    this.lastAcknowledgedSequence = this.sequence;
    this.score = message.score || 0;
    this.onScore?.(this.score);
    this.onBestScore?.(message.bestScore ?? null);
    this.onConnected?.(true);
    this.setConnection('Đã kết nối');
  }

  acceptState(message) {
    this.acceptFruitSnapshot(message);
    if (Number.isInteger(message.sequence) && message.sequence > this.lastAcknowledgedSequence) {
  this.lastAcknowledgedSequence = message.sequence;
  if (!message.accepted
      && message.sequence > this.respawnSequence
      && !this.ignoreServerCorrections) {
    this.player.correctPosition(message.row, message.col);
    this.syncCollected(message.collected);
  }
}
  }

  acceptFinished(message) {
    this.score = message.score || 0;
    this.onScore?.(this.score);
    this.onBestScore?.(message.bestScore ?? null);
    const result = getAuthoritativeFinishMessage(message);
    this.onMessage?.(result.text);
    this.onGameResult?.(result);
    this.onConnected?.(false);
    this.setConnection('Đã kết thúc ván');
    if (result.kind === 'success') this.onSaved?.();
    else this.onSaveFailed?.();
  }

  showServerError(message) {
    this.onConnected?.(false);
    this.setConnection(message.message || 'Máy chủ từ chối thao tác.');
  }

  failSave(message) {
    this.onGameResult?.({ kind: 'error', text: message || 'Không nhận được xác nhận kết quả từ máy chủ.' });
    this.onMessage?.(message || 'Không nhận được xác nhận kết quả từ máy chủ.');
    if (message) this.setConnection(message);
    this.onSaveFailed?.();
  }

  setConnection(message) {
    this.onConnection?.(message);
  }

  syncCollected(cells) {
    if (Array.isArray(cells)) {
      this.collected = new Set(cells);
      this.renderer.syncCollected(this.collected);
    }
  }

  requestFinish() {
    this.onGameResult?.({ kind: 'pending', text: 'Đang chờ máy chủ xử lý kết quả…' });
    this.onMessage?.('Đang chờ máy chủ xử lý kết quả…');
    this.socket.finish();
  }

  finish() {
    this.stateMachine.finish(this);
  }

  stop() {
    this.disposed = true;
    this.keyboard.stop();
    if (this.wallPassTimeout) clearTimeout(this.wallPassTimeout);
    if (this.animationFrame !== null) window.cancelAnimationFrame(this.animationFrame);
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.socket.close();
  }

   // MỚI: trừ mạng (dùng cho cả bẫy và ghost)
  loseLife(cause, message) {
  this.lives -= 1;
  this.onLives?.(this.lives);
  this.onMessage?.(`${message} Còn ${Math.max(this.lives, 0)} mạng`);
 if (this.lives <= 0) {
  this.onGameOver?.('lose');
  this.finish();
  return;
}

  this.player.correctPosition(RESPAWN_CELL.row, RESPAWN_CELL.col);

  // Đưa ma về chỗ xuất phát để không đứng chờ sẵn
  this.ghosts.forEach((ghost, i) => {
    const spawn = this.mapDefinition.spawns.ghosts[i];
    if (!spawn) return;
    ghost.row = spawn.row;
    ghost.col = spawn.col;
    ghost.movement = null;
  });

  this.invulnerableUntil = Date.now() + 2500;
  this.sequence += 1;
  this.respawnSequence = this.sequence; // các phản hồi cũ hơn mốc này sẽ bị bỏ qua
  this.ignoreServerCorrections = !BACKEND_SUPPORTS_EVENTS;

  if (BACKEND_SUPPORTS_EVENTS) {
    this.socket.sendEvent({
      type: 'LIFE_LOST',
      cause,
      sequence: this.sequence,
      row: RESPAWN_CELL.row,
      col: RESPAWN_CELL.col,
      lives: this.lives,
      timestamp: Date.now(),
    });
  }
}

  // MỚI: va chạm ghost
  checkGhostCollision() {
    if (Date.now() < this.invulnerableUntil) return;
    const p = this.player.getRenderPosition();
    const hit = this.ghosts.some((ghost) => {
      const g = ghost.getRenderPosition();
      return Math.hypot(p.row - g.row, p.col - g.col) < 0.6;
    });
    if (hit) this.loseLife('ghost', 'Bạn bị ma bắt!');
  }

}
