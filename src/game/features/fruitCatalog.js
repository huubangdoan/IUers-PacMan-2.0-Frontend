// Shared display metadata and score reference; the server owns gameplay state.
export const FRUIT_CATALOG = Object.freeze({
  apple: { label: 'Apple', spriteKey: 'fruit/apple.webp', pointsInSpec: 200 },
  chilli: { label: 'Chilli', spriteKey: 'fruit/chilli.webp', pointsInSpec: 50 },
  watermelon: { label: 'Watermelon', spriteKey: 'fruit/watermelon.webp', pointsInSpec: 0 },
  durian: { label: 'Durian', spriteKey: 'fruit/durian.webp', pointsInSpec: 100 },
  kiwi: { label: 'Kiwi', spriteKey: 'fruit/kiwi.webp', pointsInSpec: 150 },
  dragonfruit: { label: 'Dragon Fruit', spriteKey: 'fruit/dragonfruit.webp', pointsInSpec: 200 },
});

export function normalizeFruitType(raw) {
  const type = String(raw ?? '').trim().toLowerCase().replace(/[\s_-]/g, '');
  const canonical = type === 'chili' ? 'chilli' : type;
  return Object.hasOwn(FRUIT_CATALOG, canonical) ? canonical : null;
}

export function normalizeFruitPickup(pickup) {
  if (!pickup || typeof pickup !== 'object') return null;
  const fruitType = normalizeFruitType(pickup.fruitType ?? pickup.type);
  return fruitType ? { ...pickup, fruitType } : null;
}

// Reject invalid, duplicate or consumed fruits in a server snapshot.
export function normalizeVisibleFruits(fruits, map) {
  if (!Array.isArray(fruits) || !Array.isArray(map)) return [];
  const seen = new Set();
  return fruits.flatMap((fruit) => {
    if (!fruit || fruit.consumed === true || fruit.active === false) return [];
    const fruitType = normalizeFruitType(fruit.fruitType ?? fruit.type);
    const { row, col } = fruit;
    const id = fruit.fruitId ?? fruit.id;
    if (!fruitType || id == null || !Number.isInteger(row) || !Number.isInteger(col)
      || row < 0 || row >= map.length || col < 0 || col >= map[row].length
      || map[row][col] === 1 || seen.has(String(id))) return [];
    seen.add(String(id));
    return [{ id: String(id), fruitType, row, col }];
  });
}
