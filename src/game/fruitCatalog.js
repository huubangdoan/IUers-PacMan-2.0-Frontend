// Visual-only fruit metadata. Server owns spawn, pickup, score and effects.
export const FRUIT_CATALOG = Object.freeze({
  apple: { label: 'Apple', spriteKey: 'fruit/apple.webp', pointsInSpec: 200 },
  chilli: { label: 'Chilli', spriteKey: 'fruit/chilli.webp', pointsInSpec: 50 },
  watermelon: { label: 'Watermelon', spriteKey: 'fruit/watermelon.webp', pointsInSpec: 0 },
});

export function normalizeFruitType(raw) {
  const type = String(raw ?? '').trim().toLowerCase().replace(/[\s_-]/g, '');
  return type === 'chili' ? 'chilli' : Object.hasOwn(FRUIT_CATALOG, type) ? type : null;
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
