import MovingEntity from './MovingEntity.js';
import { FleeMovementStrategy, RandomMoveStrategy } from './GhostMovementStrategy.js';

export default class Ghost extends MovingEntity {
  constructor(spawn, strategy, speed = (2.1 + Math.random() * 0.7) * 1.25) {
    super(spawn, speed, 'left');
    this.type = spawn.type;
    this.strategy = strategy;
    this.randomStrategy = new RandomMoveStrategy();
    this.fleeStrategy = new FleeMovementStrategy();
  }

  update(deltaSeconds, map, player, { frozen = false, disguised = false, repel = false } = {}) {
    if (frozen) return;
    if (!this.movement) {
      const distance = Math.abs(this.row - player.row) + Math.abs(this.col - player.col);
      const strategy = disguised
        ? this.randomStrategy
        : repel && distance <= 3
          ? this.fleeStrategy
          : this.strategy;
      const choice = strategy.choose(this, player, map);
      if (!choice) return;
      this.beginMove(choice.direction, choice.target);
    }
    this.advance(deltaSeconds);
  }
}
