import { normalizeFruitType } from './fruitCatalog.js';

// Only consumes authoritative server timestamps. Missing expiry stays unspecified;
// the UI must NOT start its own duration when reconnecting.
export function normalizeServerEffects(message) {
  if (!message || typeof message !== 'object') return null;
  const raw = Array.isArray(message.effects) ? message.effects
    : Array.isArray(message.activeEffects) ? message.activeEffects : null;
  if (!raw) return null; // Partial STATE updates may not include effects.
  const seen = new Set();
  return raw.flatMap((item) => {
    if (!item || item.active === false) return [];
    const fruitType = normalizeFruitType(item.fruitType ?? item.type);
    if (!fruitType) return [];
    const expiresAt = item.expiresAt ?? item.expiry;
    if (typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt))) return [];
    const id = String(item.id ?? item.effectId ?? fruitType);
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ id, fruitType, expiresAt }];
  });
}

export function getAuthoritativeFinishMessage(message) {
  if (message.saved === true || message.scoreSaved === true || message.persisted === true) {
    return { kind: 'success', text: 'Đã lưu điểm theo xác nhận từ máy chủ.' };
  }
  if (message.saved === false || message.scoreSaved === false || message.persisted === false) {
    return { kind: 'error', text: 'Ván đã kết thúc nhưng điểm chưa được lưu.' };
  }
  if (message.result === 'WON' || message.result === 'LOST') {
    return {
      kind: 'success',
      text: message.result === 'WON'
        ? 'Bạn đã thắng! Điểm đã được lưu.'
        : 'Bạn đã thua. Điểm đã được lưu.',
    };
  }
  if (message.result === 'ABANDONED') {
    return { kind: 'error', text: 'Ván chưa kết thúc nên điểm chưa được lưu.' };
  }
  return { kind: 'unknown', text: 'Ván đã kết thúc; máy chủ chưa xác nhận trạng thái lưu điểm.' };
}
