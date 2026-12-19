import api from './api';

// api.js already adds the JWT and returns response.data.
export const getSkinCatalog = () => api.get('/cosmetics/catalog');
export const getSkinInventory = (signal) => api.get('/me/inventory', { signal });
export const rollGacha = (count, idempotencyKey) =>
  api.post('/gacha/roll', { count, idempotencyKey });
export const selectOwnedSkin = (skinId) =>
  api.put('/me/skin', { skinId });

export function extractSelectedSkinId(inventory) {
  const data = inventory?.data && !Array.isArray(inventory.data)
    ? inventory.data
    : inventory;
  return data?.selectedSkinId ?? data?.selectedSkin?.id ?? data?.selected ?? null;
}
