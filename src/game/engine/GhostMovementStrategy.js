import Queue from '../../utils/Queue.js';
import {
  CARDINAL_DIRECTIONS,
  getNeighbor,
  isOpenTile,
  OPPOSITE_DIRECTION,
} from './directions.js';

class GhostStrategy {
  getOpenMoves(ghost, map) {
    return CARDINAL_DIRECTIONS
      .map((direction) => ({ direction, target: getNeighbor(ghost, direction) }))
      .filter(({ target }) => isOpenTile(map, target.row, target.col));
  }

  pick(moves) {
    return moves[Math.floor(Math.random() * moves.length)] ?? null;
  }
}

export class RandomMoveStrategy extends GhostStrategy {
  choose(ghost, _player, map) {
    const moves = this.getOpenMoves(ghost, map);
    const forwardMoves = moves.filter(
      ({ direction }) => direction.name !== OPPOSITE_DIRECTION[ghost.direction],
    );
    return this.pick(forwardMoves.length ? forwardMoves : moves);
  }
}

export class GreedyChaseStrategy extends GhostStrategy {
  choose(ghost, player, map) {
    const moves = this.getOpenMoves(ghost, map);
    if (!moves.length) return null;

    const distance = ({ target }) => (
      Math.abs(target.row - player.row) + Math.abs(target.col - player.col)
    );
    const closestDistance = Math.min(...moves.map(distance));
    return this.pick(moves.filter((move) => distance(move) === closestDistance));
  }
}

export class FleeMovementStrategy extends GhostStrategy {
  choose(ghost, player, map) {
    const moves = this.getOpenMoves(ghost, map);
    if (!moves.length) return null;

    const distance = ({ target }) => (
      Math.abs(target.row - player.row) + Math.abs(target.col - player.col)
    );
    const farthestDistance = Math.max(...moves.map(distance));
    return this.pick(moves.filter((move) => distance(move) === farthestDistance));
  }
}

const DIRECTION_VECTORS = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

function getInterceptTarget(ghost, player, map) {
  const distance = Math.abs(ghost.row - player.row) + Math.abs(ghost.col - player.col);
  const lookAhead = ghost.type === 'pinky' && distance > 4 ? 4
    : ghost.type === 'inky' && distance > 3 ? 2
    : 0;
  const vector = lookAhead > 0 ? DIRECTION_VECTORS[player.direction] : null;
  if (!vector) return { row: player.row, col: player.col };

  let target = { row: player.row, col: player.col };
  for (let step = 0; step < lookAhead; step += 1) {
    const next = { row: target.row + vector.row, col: target.col + vector.col };
    if (!isOpenTile(map, next.row, next.col)) break;
    target = next;
  }
  return target;
}

export class BfsChaseStrategy extends GhostStrategy {
  findFirstStep(ghost, goal, map, avoidReverse = true) {
    const keyOf = (cell) => `${cell.row}:${cell.col}`;
    const start = { row: ghost.row, col: ghost.col };

    const queue = new Queue();
    const visited = new Set([keyOf(start)]);   // các ô đã ghé qua
    const firstStep = new Map();               // ô -> bước ĐẦU TIÊN để tới được ô đó

    queue.enqueue(start);
    while (!queue.isEmpty()) {
      const cell = queue.dequeue();

      // Tới mục tiêu rồi: trả về bước đầu tiên của con đường
      if (cell.row === goal.row && cell.col === goal.col) {
        return firstStep.get(keyOf(cell)) ?? null;
      }

      const isStart = cell.row === start.row && cell.col === start.col;
      CARDINAL_DIRECTIONS.forEach((direction) => {
        if (isStart && avoidReverse && direction.name === OPPOSITE_DIRECTION[ghost.direction]) return;
        const target = getNeighbor(cell, direction);
        const key = keyOf(target);
        const isGoalCell = target.row === goal.row && target.col === goal.col;
        if (visited.has(key) || !(isOpenTile(map, target.row, target.col) || isGoalCell)) return;

        visited.add(key);
        // Nếu cell là ô xuất phát thì bước đầu là hướng này,
        // còn không thì thừa hưởng bước đầu của ô cha
        firstStep.set(key, firstStep.get(keyOf(cell)) ?? { direction, target });
        queue.enqueue(target);
      });
    }
    return null;
  }

  choose(ghost, player, map) {
    const goal = getInterceptTarget(ghost, player, map);
    return this.findFirstStep(ghost, goal, map, true)
      ?? ((goal.row !== player.row || goal.col !== player.col)
        ? this.findFirstStep(ghost, player, map, true)
        : null)
      ?? this.findFirstStep(ghost, player, map, false);
  }
}
export class WeightedGhostStrategy {
  constructor({ random = new RandomMoveStrategy(), chase = new GreedyChaseStrategy(), randomChance = 0.7 } = {}) {
    this.random = random;
    this.chase = chase;
    this.randomChance = randomChance;
  }

  choose(ghost, player, map) {
    const strategy = Math.random() < this.randomChance ? this.random : this.chase;
    return strategy.choose(ghost, player, map) ?? this.random.choose(ghost, player, map);
  }
}
