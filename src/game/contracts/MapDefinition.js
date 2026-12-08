/** @typedef {{ row: number, col: number }} Cell */

/**
 * A rectangular map definition consumed by the game engine.
 * `grid` uses 1 for walls and 0 for walkable cells.
 * @typedef {Object} MapDefinition
 * @property {string} id
 * @property {string} name
 * @property {number[][]} grid
 * @property {{ player: Cell, ghosts: Array<Cell & { type: string }> }} spawns
 * @property {Record<string, Object>} features
 */
const VALID_TILE_TYPES = new Set([0, 1, 2, 7, 8, 9]);
/**
 * @param {MapDefinition} map
 * @returns {MapDefinition}
 */
export function validateMapDefinition(map) {
  if (!map?.id || !Array.isArray(map.grid) || map.grid.length === 0) {
    throw new Error('Map requires an id and a non-empty grid.');
  }

  const width = map.grid[0]?.length;
  if (!width || map.grid.some((row) => !Array.isArray(row) || row.length !== width)) {
    throw new Error(`Map "${map.id}" grid must be rectangular.`);
  }
  if (map.grid.some((row) => row.some((tile) => !VALID_TILE_TYPES.has(tile)))) {
    throw new Error(`Map "${map.id}" grid cells must be valid tile types (0, 1, 2, 7, 8, 9).`);
  }

  const isWalkable = ({ row, col }) => {
    const tile = map.grid[row]?.[col];
    return Number.isInteger(row) && Number.isInteger(col) && tile !== undefined && tile !== 1;
  };
  if (!map.spawns || !isWalkable(map.spawns.player)) {
    throw new Error(`Map "${map.id}" player spawn must be a walkable cell.`);
  }
  if (!Array.isArray(map.spawns.ghosts) || map.spawns.ghosts.some(
    (spawn) => !spawn.type || !isWalkable(spawn),
  )) {
    throw new Error(`Map "${map.id}" ghost spawns must have a type and be walkable cells.`);
  }
  if (!map.features || typeof map.features !== 'object' || Array.isArray(map.features)) {
    throw new Error(`Map "${map.id}" features must be a feature configuration object.`);
  }

  return map;
}
