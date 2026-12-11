import { normalizeFruitType } from './fruitCatalog.js';

export function getActiveFruitTypes(effects, nowMs = Date.now(), serverOffsetMs = 0) {
  return new Set((Array.isArray(effects) ? effects : []).flatMap((effect) => {
    const fruitType = normalizeFruitType(effect?.fruitType ?? effect?.type);
    const expiresAt = Date.parse(effect?.expiresAt ?? '');
    return fruitType && Number.isFinite(expiresAt) && expiresAt > nowMs + serverOffsetMs
      ? [fruitType]
      : [];
  }));
}

export function getFarthestOpenCell(map, origin, excludedCells = []) {
  let farthest = null;
  let farthestDistance = -1;
  const excluded = new Set(excludedCells.map(({ row, col }) => `${row}:${col}`));
  map.forEach((row, rowIndex) => row.forEach((tile, colIndex) => {
    if (tile !== 0 || excluded.has(`${rowIndex}:${colIndex}`)) return;
    const distance = Math.abs(rowIndex - origin.row) + Math.abs(colIndex - origin.col);
    if (distance > farthestDistance) {
      farthest = { row: rowIndex, col: colIndex };
      farthestDistance = distance;
    }
  }));
  return farthest;
}
