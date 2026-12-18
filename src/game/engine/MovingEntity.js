export default class MovingEntity {
  constructor(spawn, speed, direction = 'left') {
    this.row = spawn.row;
    this.col = spawn.col;
    this.speed = speed;
    this.direction = direction;
    this.movement = null;
    this.overflowSeconds = 0;
  }

  getCell() {
    return { row: this.row, col: this.col };
  }

  getRenderPosition() {
    if (!this.movement) return this.getCell();
    const { from, to, progress } = this.movement;
    return {
      row: from.row + (to.row - from.row) * progress,
      col: from.col + (to.col - from.col) * progress,
    };
  }

  beginMove(direction, target) {
    this.direction = direction.name;
    this.movement = {
      from: this.getCell(),
      to: target,
      progress: 0,
    };
  }

  advance(deltaSeconds) {
    if (!this.movement) return false;
    this.movement.progress += deltaSeconds * this.speed;
    if (this.movement.progress < 1) return false;

    // Carry sub-frame overshoot across tile boundaries so movement stays smooth.
    this.overflowSeconds = this.speed > 0
      ? Math.min((this.movement.progress - 1) / this.speed, 0.99 / this.speed)
      : 0;
    this.row = this.movement.to.row;
    this.col = this.movement.to.col;
    this.movement = null;
    return true;
  }

  takeOverflowSeconds() {
    const overflow = this.overflowSeconds;
    this.overflowSeconds = 0;
    return overflow;
  }
}
