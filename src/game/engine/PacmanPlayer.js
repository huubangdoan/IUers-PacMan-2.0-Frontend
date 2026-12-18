import MovingEntity from './MovingEntity.js';

const TURN_BUFFER_MS = 350;

export default class PacmanPlayer extends MovingEntity {
  constructor(spawn, speed = 6.25) {
    super(spawn, speed, 'left');
    this.pendingDirection = null;
    this.pendingDirectionAt = 0;
    this.canPassWall = false;
  }

  queueDirection(direction, now = Date.now()) {
    this.pendingDirection = direction;
    this.pendingDirectionAt = now;
  }

  getPendingDirection(now = Date.now()) {
    if (!this.pendingDirection) return null;
    if (now - this.pendingDirectionAt > TURN_BUFFER_MS) {
      this.pendingDirection = null;
      return null;
    }
    return this.pendingDirection;
  }

  clearPendingDirection() {
    this.pendingDirection = null;
  }

  correctPosition(row, col) {
    this.row = row;
    this.col = col;
    this.pendingDirection = null;
    this.movement = null;
    this.overflowSeconds = 0;
  }
}
