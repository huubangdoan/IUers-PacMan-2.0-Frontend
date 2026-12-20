import { loadSprites } from '../assets/sprites';
import { validateGameMode } from '../contracts/GameMode';
import { validateMapDefinition } from '../contracts/MapDefinition';
import { getMapDefinition } from '../data/maps';
import { DEFAULT_GAME_MODE, getGameMode } from '../data/modes';
import FeatureManager from '../features/FeatureManager';
import { normalizeFruitPickup, normalizeVisibleFruits } from '../features/fruitCatalog';
import { getAuthoritativeFinishMessage, normalizeServerEffects } from '../features/fruitEffectsState';
import { getActiveFruitTypes, getFarthestOpenCell } from '../features/fruitGameplay';
import { getRandomEventDelay, isRandomEventActive } from '../features/randomEventState.js';
import { findNearestGhost, getEpicSkinAbility } from '../features/epicSkinAbilities';
import { soundEngine } from '../audio/soundEngine';
import { loadFruitSprites } from '../assets/fruitSprites';
import GameRenderer from '../rendering/GameRenderer';
import EntityFactory from './EntityFactory';
import GameSocket from './GameSocket';
import GameStateMachine from './GameStateMachine';
import KeyboardController from './KeyboardController';
import { getNeighbor, isOpenTile } from './directions';


export default class PacmanGame {
  constructor(canvas, {
    tileSize = 32,
    socketUrl,
    mapDefinition,
    gameMode = DEFAULT_GAME_MODE,
    playerSkinId,
    onConnection,
    onConnected,
    onScore,
    onBestScore,
    onMessage,
    onSaved,
    onSaveFailed,
    onFruitEffects,
    onFruitCollected,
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
    this.playerSkinId = playerSkinId;
    this.map = this.mapDefinition.grid;
    this.features = new FeatureManager(this.mapDefinition, this.gameMode);
    this.renderer = new GameRenderer(canvas, this.map, tileSize);
    this.entityFactory = new EntityFactory({ randomGhostMoveChance: this.gameMode.rules.randomGhostMoveChance });
    this.player = this.entityFactory.createPlayer(this.mapDefinition.spawns.player);
    this.basePlayerSpeed = this.player.speed;
    this.ghosts = this.entityFactory.createGhosts(this.mapDefinition.spawns.ghosts);
    this.baseGhostSpeeds = this.ghosts.map((ghost) => ghost.speed);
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
    this.onFruitCollected = onFruitCollected;
    this.onGameResult = onGameResult;
    this.fruits = [];
    this.fruitEffects = [];
    this.randomEvent = null;
    this.randomEventTimer = null;
    this.activeFruitTypes = new Set();
    this.durianShield = false;
    this.serverOffsetMs = 0;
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
    this.nextEpicAbilityAt = 0;
    this.skinGhostSlowUntil = 0;
    this.skinGhostSpeedMultiplier = 1;
    this.skinFreezeUntil = 0;
    this.skinRepelUntil = 0;
    this.skinSpeedUntil = 0;
    this.skinSpeedMultiplier = 1;
    this.lives = 3;
    this.invulnerableUntil = 0;
    this.pendingServerEvent = null;
    this.onLives = onLives; // thêm onLives vào tham số constructor để HUD hiển thị
    this.onGameOver = onGameOver;
    this.lives = 3;
    this.invulnerableUntil = 0;
    this.totalDots = this.map.flat().filter((tile) => tile === 0).length;
    this.respawnSequence = 0;
  }

  async start() {
    this.keyboard.start();
    this.unsubscribers = [
      this.socket.on('message', this.handleSocketMessage),
      this.socket.on('error', (error) => {
        this.stateMachine.handleMessage(this, { type: 'ERROR', message: error.message });
      }),
      this.socket.on('close', () => {
        this.clearRandomEventTimer();
        this.stateMachine.handleClose(this);
      }),
    ];

    this.connect();
    soundEngine.playMapBgm(this.mapDefinition.id);

    try {
      const requestedSkinId = this.playerSkinId;
      const [sprites, fruitSprites] = await Promise.all([
        loadSprites(requestedSkinId),
        loadFruitSprites(),
      ]);
      if (this.disposed) return;

      const finalSprites = this.playerSkinId !== requestedSkinId
        ? await loadSprites(this.playerSkinId)
        : sprites;
      if (this.disposed) return;

      this.sprites = { ...finalSprites, ...fruitSprites };

      if (this.disposed) return;
      this.renderer.initialize(this.sprites, this.collected, {
        dotsEnabled: this.features.hasEnabled('dots'),
        fog: this.getEffectiveFog(),
        mapId: this.mapDefinition.id,
      });
      this.features.initialize(this);
      this.basePlayerSpeed = this.player.speed;
      this.frame = this.frame.bind(this);
      this.animationFrame = window.requestAnimationFrame(this.frame);
    } catch (error) {
      console.error('Không tải được sprite game:', error);
      this.setConnection('Không tải được hình ảnh game.');
    }
  }

  async setPlayerSkin(skinId) {
    if (this.disposed || skinId === this.playerSkinId) return;
    this.playerSkinId = skinId;
    if (this.renderer) {
      this.renderer.fog = this.getEffectiveFog();
    }
    if (!this.sprites) return;
    try {
      const sprites = await loadSprites(skinId);
      if (!this.disposed) this.sprites = { ...this.sprites, ...sprites };
    } catch {
      // Keep existing sprites if skin reload fails.
    }
  }

  getEffectiveFog() {
    const baseFog = this.mapDefinition.fog ?? null;
    if (!baseFog) return null;
    const ability = getEpicSkinAbility(this.playerSkinId);
    if (!ability?.fogMultiplier) return baseFog;
    return { ...baseFog, radius: Math.round(baseFog.radius * ability.fogMultiplier) };
  }

  connect() {
    const token = localStorage.getItem('token');
    if (!token) {
      this.setConnection('Phiên đăng nhập không hợp lệ. Hãy đăng nhập lại.');
      return;
    }
    this.socket.connect(token, {
      mapId: this.mapDefinition.id,
      modeId: this.gameMode.id,
      skinId: this.playerSkinId,
    });
  }

  queueMove(direction) {
    this.player.queueDirection(direction);
    if (!this.player.movement) this.startNextPlayerMove();
  }

  startNextPlayerMove(continueCurrent = false) {
    if (this.pendingServerEvent || this.stateMachine.state.name !== 'playing' || this.player.movement) return false;

    const buffered = this.player.getPendingDirection();
    if (buffered && this.tryStartPlayerMove(buffered)) {
      this.player.clearPendingDirection();
      return true;
    }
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
    this.refreshFruitEffects();
    this.stateMachine.update(this, deltaSeconds);
    this.features.update(this, deltaSeconds);

    const wallPassTimeLeft = Math.max(0, this.wallPassEndTime - Date.now());

    const activeFruitTypes = this.durianShield
      ? new Set([...this.activeFruitTypes, 'durian'])
      : this.activeFruitTypes;

    const now = Date.now();
    const appleEffect = this.fruitEffects.find((e) => e.fruitType === 'apple');
    const appleExpiringSoon = Boolean(
      appleEffect && appleEffect.expiresAt - (now + this.serverOffsetMs) > 0
      && appleEffect.expiresAt - (now + this.serverOffsetMs) <= 1500
    );
    this.renderer.draw({
      sprites: this.sprites,
      pacman: this.player,
      ghosts: this.ghosts,
      timestamp,
      fruits: this.fruits,
      activeFruitTypes,
      wallPassTimeLeft,
      playerSkinId: this.playerSkinId,
      appleExpiringSoon,
      speedDoubleActive: isRandomEventActive(
        this.randomEvent,
        'SPEED_DOUBLE',
        now,
        this.serverOffsetMs
      ),
      randomEventFlash: isRandomEventActive(
        this.randomEvent,
        'FLASH',
        now,
        this.serverOffsetMs
      ),
    });
    this.animationFrame = window.requestAnimationFrame(this.frame);
  }

  advancePlayer(deltaSeconds) {
    if (!this.player.movement) this.startNextPlayerMove();
    if (!this.player.movement || !this.player.advance(deltaSeconds)) return;

    const overflowSeconds = this.player.takeOverflowSeconds();
    const currentCell = this.player.getCell();
    
    this.features.onPlayerEnterCell(this, currentCell);
    if (this.collected.size >= this.totalDots) {
      this.onMessage?.('YOU WIN!');
this.onGameOver?.('win');
this.finish();
return;
}
    this.handleSpecialTiles(currentCell);
    if (this.startNextPlayerMove(true) && overflowSeconds > 0) {
      this.player.advance(overflowSeconds);
    }
  }

  handleSpecialTiles(cell) {
    const tileType = this.map[cell.row]?.[cell.col];
    if (tileType === 7) {
      this.sendServerEvent('TELEPORT');
    } else if (tileType === 8) {
      if (Date.now() >= this.invulnerableUntil) this.loseLife('trap', 'Bạn đã sập bẫy!');
    } else if (tileType === 9) {
      this.sendServerEvent('WALLHACK_ACTIVATED');
    }
  }

  sendServerEvent(type, payload = {}) {
    if (this.pendingServerEvent) return;
    this.pendingServerEvent = type;
    this.sequence += 1;
    this.socket.sendEvent({ type, sequence: this.sequence, ...payload });
  }

  activateWallPass(durationMs) {
    this.player.canPassWall = durationMs > 0;
    this.wallPassEndTime = Date.now() + durationMs;
    if (this.wallPassTimeout) clearTimeout(this.wallPassTimeout);
    this.wallPassTimeout = setTimeout(() => {
      this.player.canPassWall = false;
      this.wallPassEndTime = 0;
    }, durationMs);
  }

  updateGhosts(deltaSeconds) {
    const now = Date.now();
    if (this.stateMachine.state.name === 'playing') {
      this.updateEpicSkinAbility(now);
    }
    const frozen = this.activeFruitTypes.has('watermelon') || now < this.skinFreezeUntil;
    if (frozen) return;
    const targetPlayer = { ...this.player.getCell(), direction: this.player.direction };
    this.ghosts.forEach((ghost) => ghost.update(deltaSeconds, this.map, targetPlayer, {
      disguised: this.activeFruitTypes.has('kiwi'),
      repel: this.activeFruitTypes.has('dragonfruit') || now < this.skinRepelUntil,
    }));
  }

  updateEpicSkinAbility(now) {
    const ability = getEpicSkinAbility(this.playerSkinId);
    if (!ability?.cooldownMs || now < this.nextEpicAbilityAt) return;

    const from = this.player.getRenderPosition();
    let targetPos = null;
    let ghostSnapshots = [];

    if (ability.id === 'infinity_snap') {
      const nearest = findNearestGhost(from, this.ghosts);
      if (!nearest) return;
      targetPos = nearest.ghost.getRenderPosition();
      this.respawnGhost(nearest.ghost);
    } else if (ability.id === 'repulsor_blast') {
      const nearest = findNearestGhost(from, this.ghosts);
      if (!nearest || nearest.distance > ability.triggerRange) return;
      targetPos = nearest.ghost.getRenderPosition();
      this.teleportGhostAway(nearest.ghost);
    } else if (ability.id === 'slow_ghosts') {
      this.skinGhostSlowUntil = now + ability.durationMs;
      this.skinGhostSpeedMultiplier = ability.ghostSpeedMultiplier ?? 0.65;
      ghostSnapshots = this.ghosts.map((g) => g.getRenderPosition());
    } else if (ability.id === 'freeze_ghosts') {
      this.skinFreezeUntil = now + ability.durationMs;
    } else if (ability.id === 'repel_ghosts') {
      this.skinRepelUntil = now + ability.durationMs;
    } else if (ability.id === 'speed_burst') {
      this.skinSpeedUntil = now + ability.durationMs;
      this.skinSpeedMultiplier = ability.speedMultiplier ?? 1.15;
    } else {
      return;
    }

    this.nextEpicAbilityAt = now + ability.cooldownMs;
    this.onMessage?.(`${ability.label}: ${ability.description}`);
    this.renderer?.showEpicSkillEffect?.({
      abilityId: ability.id,
      from,
      to: targetPos,
      ghosts: ghostSnapshots,
    });
    soundEngine.playSkill();
  }

  handleSocketMessage(message) {
    this.stateMachine.handleMessage(this, message);
  }

  acceptFruitSnapshot(message) {
    const serverTime = Date.parse(message.serverTime ?? '');
    if (Number.isFinite(serverTime)) this.serverOffsetMs = serverTime - Date.now();
    if (Object.hasOwn(message, 'randomEvent')) this.randomEvent = message.randomEvent;
    if (Array.isArray(message.fruits)) {
      this.fruits = normalizeVisibleFruits(message.fruits, this.map);
    }
    const effects = normalizeServerEffects(message);
    if (effects !== null) {
      this.fruitEffects = effects;
      this.onFruitEffects?.(effects, this.serverOffsetMs);
    }
    this.refreshFruitEffects();
    this.scheduleRandomEventTick(message);
  }

  refreshFruitEffects() {
    this.activeFruitTypes = getActiveFruitTypes(
      this.fruitEffects,
      Date.now(),
      this.serverOffsetMs
    );
    const randomSpeedActive = isRandomEventActive(
      this.randomEvent,
      'SPEED_DOUBLE',
      Date.now(),
      this.serverOffsetMs
    );
    const skinSpeedActive = Date.now() < (this.skinSpeedUntil ?? 0);
    this.player.speed = this.basePlayerSpeed
      * (this.activeFruitTypes.has('chilli') ? 1.5 : 1)
      * (randomSpeedActive ? 2 : 1)
      * (skinSpeedActive ? (this.skinSpeedMultiplier ?? 1) : 1);
    const skinGhostSlowActive = Date.now() < (this.skinGhostSlowUntil ?? 0);
    this.ghosts.forEach((ghost, index) => {
      ghost.speed = this.baseGhostSpeeds[index]
        * (randomSpeedActive ? 2 : 1)
        * (skinGhostSlowActive ? (this.skinGhostSpeedMultiplier ?? 1) : 1);
    });
  }

  applyConfirmedFruitPickup(pickup, visibleFruit) {
    const confirmedPickup = normalizeFruitPickup(pickup);
    if (!confirmedPickup) return;
    soundEngine.playFruit();
    if (visibleFruit) this.renderer.showFruitPickup(visibleFruit);
    this.onFruitCollected?.(confirmedPickup);
    if (confirmedPickup.fruitType === 'durian') {
      this.durianShield = true;
      this.renderer?.showFloatingText?.(
        visibleFruit?.row ?? this.player.row,
        visibleFruit?.col ?? this.player.col,
        'SHIELD!',
        '#84cc16'
      );
      this.onMessage?.('Durian: tạo 1 khiên gai chặn Ghost (1 lần, không cộng dồn).');
      return;
    }
    const floatLabels = {
      apple: '+200',
      chilli: 'SPEED!',
      watermelon: 'FROZEN!',
      kiwi: 'GHOST!',
      dragonfruit: 'REPEL!',
    };
    this.renderer?.showFloatingText?.(
      visibleFruit?.row ?? this.player.row,
      visibleFruit?.col ?? this.player.col,
      floatLabels[confirmedPickup.fruitType] ?? '+BOOST'
    );
    const labels = {
      apple: 'Apple: +200 điểm, ăn được Ghost trong 5 giây.',
      chilli: 'Chilli: tăng tốc trong 5 giây.',
      watermelon: 'Watermelon: đóng băng Ghost trong 5 giây.',
      kiwi: 'Kiwi: ngụy trang trong 5 giây.',
      dragonfruit: 'Dragon Fruit: đẩy lùi Ghost gần bạn trong 5 giây.',
    };
    this.onMessage?.(labels[confirmedPickup.fruitType] ?? `Đã nhặt ${confirmedPickup.fruitType}.`);
  }

  scheduleRandomEventTick(message) {
    const delay = getRandomEventDelay(message, Date.now(), this.serverOffsetMs);
    if (delay === null) {
      this.clearRandomEventTimer();
      return;
    }
    if (this.randomEventTimer !== null) clearTimeout(this.randomEventTimer);
    this.randomEventTimer = setTimeout(() => {
      this.randomEventTimer = null;
      this.requestRandomEventTick();
    }, delay);
  }

  requestRandomEventTick() {
    if (this.disposed) return;
    if (this.stateMachine.state.name !== 'playing') return;
    if (this.pendingServerEvent) {
      this.randomEventTimer = setTimeout(() => {
        this.randomEventTimer = null;
        this.requestRandomEventTick();
      }, 100);
      return;
    }
    this.sendServerEvent('RANDOM_EVENT_TICK');
  }

  announceRandomEvent(previousEventId) {
    if (!this.randomEvent || this.randomEvent.id === previousEventId) return;
    const messages = {
      BONUS_POINTS: 'Sự kiện: +1600 điểm!',
      SPEED_DOUBLE: 'Sự kiện: Pac-Man và Ghost tăng tốc gấp đôi trong 10 giây!',
      DOTS_TO_FRUIT: `Sự kiện: các chấm biến thành ${this.randomEvent.fruitType} trong 10 giây!`,
      FLASH: 'Sự kiện bất ngờ!',
    };
    this.onMessage?.(messages[this.randomEvent.type] ?? 'Sự kiện ngẫu nhiên!');
  }

  clearRandomEventTimer() {
    if (this.randomEventTimer !== null) clearTimeout(this.randomEventTimer);
    this.randomEventTimer = null;
  }

  teleportGhostAway(ghost) {
    const destination = getFarthestOpenCell(
      this.map,
      this.player.getCell(),
      this.ghosts.map((current) => current.getCell())
    );
    if (!destination) return;
    ghost.row = destination.row;
    ghost.col = destination.col;
    ghost.movement = null;
  }

  acceptReady(message) {
    const serverSkinId = message.selectedSkinId ?? message.skinId ?? null;
    if (serverSkinId && serverSkinId !== this.playerSkinId) {
      this.setPlayerSkin(serverSkinId);
    }
    const ability = getEpicSkinAbility(serverSkinId ?? this.playerSkinId);
    this.nextEpicAbilityAt = ability?.initialDelayMs ? Date.now() + ability.initialDelayMs : 0;
    this.skinGhostSlowUntil = 0;
    this.skinGhostSpeedMultiplier = 1;
    this.skinFreezeUntil = 0;
    this.skinRepelUntil = 0;
    this.skinSpeedUntil = 0;
    this.skinSpeedMultiplier = 1;
    this.fruits = [];
    this.durianShield = false;
    this.onFruitEffects?.([]);
    this.acceptFruitSnapshot(message);
    this.player.correctPosition(message.row, message.col);
    this.syncCollected(message.collected);
    this.sequence = message.sequence || 0;
    this.lastAcknowledgedSequence = this.sequence;
    if (Number.isInteger(message.lives)) {
      this.lives = message.lives;
      this.onLives?.(this.lives);
    }
    this.score = message.score || 0;
    this.onScore?.(this.score);
    this.onBestScore?.(message.bestScore ?? null);
    this.onConnected?.(true);
    this.setConnection('Đã kết nối');
  }

  acceptState(message) {
    const previousEventId = this.randomEvent?.id;
    const pickedFruitId = message.pickedFruit?.fruitId;
    const visibleFruit = this.fruits.find((fruit) => fruit.id === String(pickedFruitId));
    this.acceptFruitSnapshot(message);
    if (!Number.isInteger(message.sequence)) return;

    if (this.pendingServerEvent && message.event === this.pendingServerEvent) {
      this.pendingServerEvent = null;
      this.sequence = message.sequence;
      this.lastAcknowledgedSequence = Math.max(this.lastAcknowledgedSequence, message.sequence);
      this.score = message.score;
      this.onScore?.(this.score);
      if (Number.isInteger(message.lives)) {
        this.lives = message.lives;
        this.onLives?.(this.lives);
      }
      this.player.correctPosition(message.row, message.col);
      this.syncCollected(message.collected);

      if (message.accepted && message.event === 'LIFE_LOST') {
        this.invulnerableUntil = Date.now() + (message.invulnerabilityRemainingMs ?? 0);
        this.ghosts.forEach((ghost, index) => {
          const spawn = this.mapDefinition.spawns.ghosts[index];
          if (!spawn) return;
          ghost.row = spawn.row;
          ghost.col = spawn.col;
          ghost.movement = null;
        });
        if (this.lives <= 0) {
          this.onGameOver?.('lose');
          this.finish();
          return;
        }
        this.onMessage?.(`Bạn đã mất mạng. Còn ${this.lives} mạng.`);
      } else if (message.accepted && message.event === 'TELEPORT') {
        this.onMessage?.('Dịch chuyển ngẫu nhiên!');
      } else if (message.accepted && message.event === 'WALLHACK_ACTIVATED') {
        this.activateWallPass(message.wallHackRemainingMs ?? 0);
        this.onMessage?.('Kích hoạt đi xuyên tường!');
      }

      this.announceRandomEvent(previousEventId);
      this.startNextPlayerMove(true);
      return;
    }

    if (message.sequence <= this.lastAcknowledgedSequence) return;
    this.lastAcknowledgedSequence = message.sequence;
    this.score = message.score;
    this.onScore?.(this.score);
    if (Number.isInteger(message.lives)) {
      this.lives = message.lives;
      this.onLives?.(this.lives);
    }
    if (!message.accepted) {
      this.player.correctPosition(message.row, message.col);
      this.syncCollected(message.collected);
      this.announceRandomEvent(previousEventId);
      return;
    }
    this.applyConfirmedFruitPickup(message.pickedFruit, visibleFruit);
    this.announceRandomEvent(previousEventId);
  }

  acceptFinished(message) {
    soundEngine.stopBgm();
    this.clearRandomEventTimer();
    this.score = message.score || 0;
    this.onScore?.(this.score);
    this.onBestScore?.(message.bestScore ?? null);
    const result = getAuthoritativeFinishMessage(message);
    if (result.kind === 'success' && message.outcome === 'win') {
      soundEngine.playWin();
      this.renderer?.showWinFireworks?.();
    } else if (message.outcome === 'lose') {
      soundEngine.playLose();
    }
    this.onMessage?.(result.text);
    this.onGameResult?.(result);
    this.onConnected?.(false);
    this.setConnection('Đã kết thúc ván');
    if (result.kind === 'success') this.onSaved?.();
    else this.onSaveFailed?.();
  }

  showServerError(message) {
    this.clearRandomEventTimer();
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
      const prevSize = this.collected?.size ?? 0;
      this.collected = new Set(cells);
      if (this.stateMachine.state.name === 'playing' && this.collected.size > prevSize) {
        soundEngine.playDot();
      }
      this.renderer.syncCollected(this.collected);
    }
  }

  requestFinish() {
    this.clearRandomEventTimer();
    this.onGameResult?.({ kind: 'pending', text: 'Đang chờ máy chủ xử lý kết quả…' });
    this.onMessage?.('Đang chờ máy chủ xử lý kết quả…');
    this.socket.finish();
  }

  finish() {
    this.stateMachine.finish(this);
  }

  stop() {
    this.disposed = true;
    soundEngine.stopBgm();
    this.keyboard.stop();
    this.clearRandomEventTimer();
    if (this.wallPassTimeout) clearTimeout(this.wallPassTimeout);
    if (this.animationFrame !== null) window.cancelAnimationFrame(this.animationFrame);
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.socket.close();
  }

   // MỚI: trừ mạng (dùng cho cả bẫy và ghost)
  loseLife(cause, message) {
  if (this.pendingServerEvent) return;
  soundEngine.playLoseLife();
  this.onMessage?.(message);
  this.sendServerEvent('LIFE_LOST', { cause });
}

  respawnGhost(ghost) {
    const spawn = this.mapDefinition.spawns.ghosts.find((item) => item.type === ghost.type);
    if (!spawn) return;
    ghost.row = spawn.row;
    ghost.col = spawn.col;
    ghost.movement = null;
  }

  // MỚI: va chạm ghost
  checkGhostCollision() {
    if (this.pendingServerEvent || Date.now() < this.invulnerableUntil
      || this.activeFruitTypes.has('kiwi')
      || (this.activeFruitTypes.has('watermelon') && !this.activeFruitTypes.has('apple'))) return;
    const p = this.player.getRenderPosition();
    const hitGhost = this.ghosts.find((ghost) => {
      const g = ghost.getRenderPosition();
      return Math.hypot(p.row - g.row, p.col - g.col) < 0.6;
    });
    if (!hitGhost) return;
    if (this.activeFruitTypes.has('apple')) {
      soundEngine.playEatGhost();
      this.respawnGhost(hitGhost);
      this.onMessage?.('Bạn đã ăn được Ghost nhờ Apple!');
      return;
    }
    if (this.durianShield) {
      soundEngine.playEatGhost();
      this.durianShield = false;
      this.respawnGhost(hitGhost);
      this.onMessage?.('Khiên gai Durian đã tiêu diệt Ghost!');
      return;
    }
    if (this.activeFruitTypes.has('dragonfruit')) {
      soundEngine.playSkill();
      this.teleportGhostAway(hitGhost);
      this.onMessage?.('Dragon Fruit đã đẩy Ghost ra xa!');
      return;
    }
    this.loseLife('ghost', 'Bạn bị ma bắt!');
  }

}
