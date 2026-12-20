export const SKIN_ABILITIES = Object.freeze({
  // EPIC
  thanos: Object.freeze({
    rarity: 'epic',
    id: 'infinity_snap',
    label: 'Infinity Snap',
    description: 'Mỗi 25s đưa 1 Ghost gần nhất về điểm xuất phát.',
    cooldownMs: 25000,
    initialDelayMs: 8000,
  }),
  ironman: Object.freeze({
    rarity: 'epic',
    id: 'repulsor_blast',
    label: 'Repulsor Blast',
    description: 'Đẩy lùi Ghost lại gần trong 2.2 ô (hồi chiêu 25s).',
    cooldownMs: 25000,
    initialDelayMs: 0,
    triggerRange: 2.2,
  }),
  batman: Object.freeze({
    rarity: 'epic',
    id: 'night_vision',
    label: 'Night Vision',
    description: 'Tăng +35% tầm nhìn trong sương mù (Fog Maze).',
    fogMultiplier: 1.35,
  }),
  joker: Object.freeze({
    rarity: 'epic',
    id: 'slow_ghosts',
    label: 'Chaos Slow',
    description: 'Mỗi 25s làm toàn bộ Ghost chậm -45% trong 4s.',
    cooldownMs: 25000,
    initialDelayMs: 8000,
    durationMs: 4000,
    ghostSpeedMultiplier: 0.55,
  }),

  // RARE
  fire: Object.freeze({
    rarity: 'rare',
    id: 'speed_burst',
    label: 'Flame Dash',
    description: 'Mỗi 35s tăng +20% tốc độ trong 2.5s.',
    cooldownMs: 35000,
    initialDelayMs: 8000,
    durationMs: 2500,
    speedMultiplier: 1.2,
  }),
  ice: Object.freeze({
    rarity: 'rare',
    id: 'freeze_ghosts',
    label: 'Frost Bite',
    description: 'Mỗi 35s đóng băng toàn bộ Ghost trong 1.8s.',
    cooldownMs: 35000,
    initialDelayMs: 10000,
    durationMs: 1800,
  }),
  devil: Object.freeze({
    rarity: 'rare',
    id: 'repulsor_blast',
    label: 'Hellfire Push',
    description: 'Đẩy lùi Ghost lại gần trong 1.8 ô (hồi chiêu 35s).',
    cooldownMs: 35000,
    initialDelayMs: 0,
    triggerRange: 1.8,
  }),
  lgbt: Object.freeze({
    rarity: 'rare',
    id: 'slow_ghosts',
    label: 'Prism Slow',
    description: 'Mỗi 35s làm Ghost chậm -35% trong 3s.',
    cooldownMs: 35000,
    initialDelayMs: 10000,
    durationMs: 3000,
    ghostSpeedMultiplier: 0.65,
  }),
  basketball: Object.freeze({
    rarity: 'rare',
    id: 'speed_burst',
    label: 'Fast Break',
    description: 'Mỗi 35s tăng +15% tốc độ trong 3s.',
    cooldownMs: 35000,
    initialDelayMs: 8000,
    durationMs: 3000,
    speedMultiplier: 1.15,
  }),
  volleyball: Object.freeze({
    rarity: 'rare',
    id: 'repulsor_blast',
    label: 'Spike Block',
    description: 'Đẩy lùi Ghost lại gần trong 1.6 ô (hồi chiêu 35s).',
    cooldownMs: 35000,
    initialDelayMs: 0,
    triggerRange: 1.6,
  }),
  tennis: Object.freeze({
    rarity: 'rare',
    id: 'repulsor_blast',
    label: 'Ace Serve',
    description: 'Đẩy lùi Ghost lại gần trong 1.7 ô (hồi chiêu 35s).',
    cooldownMs: 35000,
    initialDelayMs: 0,
    triggerRange: 1.7,
  }),
  panda: Object.freeze({
    rarity: 'rare',
    id: 'slow_ghosts',
    label: 'Zen Slow',
    description: 'Mỗi 35s làm Ghost chậm -35% trong 3s.',
    cooldownMs: 35000,
    initialDelayMs: 10000,
    durationMs: 3000,
    ghostSpeedMultiplier: 0.65,
  }),
  polarbear: Object.freeze({
    rarity: 'rare',
    id: 'freeze_ghosts',
    label: 'Arctic Chill',
    description: 'Mỗi 38s đóng băng toàn bộ Ghost trong 1.6s.',
    cooldownMs: 38000,
    initialDelayMs: 10000,
    durationMs: 1600,
  }),
  brownbear: Object.freeze({
    rarity: 'rare',
    id: 'repel_ghosts',
    label: 'Bear Roar',
    description: 'Mỗi 35s khiến Ghost tránh xa bạn trong 2.5s.',
    cooldownMs: 35000,
    initialDelayMs: 9000,
    durationMs: 2500,
  }),
  koala: Object.freeze({
    rarity: 'rare',
    id: 'night_vision',
    label: 'Eucalyptus Mist',
    description: 'Tăng +18% tầm nhìn trong sương mù (Fog Maze).',
    fogMultiplier: 1.18,
  }),
  lime: Object.freeze({
    rarity: 'rare',
    id: 'speed_burst',
    label: 'Zest Rush',
    description: 'Mỗi 35s tăng +15% tốc độ trong 2.5s.',
    cooldownMs: 35000,
    initialDelayMs: 8000,
    durationMs: 2500,
    speedMultiplier: 1.15,
  }),
  saiyan: Object.freeze({
    rarity: 'rare',
    id: 'speed_burst',
    label: 'Super Aura',
    description: 'Mỗi 35s tăng +25% tốc độ trong 2.5s.',
    cooldownMs: 35000,
    initialDelayMs: 8000,
    durationMs: 2500,
    speedMultiplier: 1.25,
  }),
  samurai: Object.freeze({
    rarity: 'rare',
    id: 'infinity_snap',
    label: 'Iaido Slash',
    description: 'Mỗi 38s đưa 1 Ghost gần nhất về điểm xuất phát.',
    cooldownMs: 38000,
    initialDelayMs: 12000,
  }),
  ghost: Object.freeze({
    rarity: 'rare',
    id: 'slow_ghosts',
    label: 'Soul Chill',
    description: 'Mỗi 35s làm Ghost chậm -35% trong 3s.',
    cooldownMs: 35000,
    initialDelayMs: 10000,
    durationMs: 3000,
    ghostSpeedMultiplier: 0.65,
  }),
});

export const EPIC_SKIN_ABILITIES = SKIN_ABILITIES;

export const normalizeSkinAbilityKey = (skinId) => String(skinId ?? '')
  .toLowerCase()
  .replace(/pac\s*man/g, '')
  .replace(/[^a-z0-9]/g, '');

export function getSkinAbility(skinId) {
  return SKIN_ABILITIES[normalizeSkinAbilityKey(skinId)] ?? null;
}

export const getEpicSkinAbility = getSkinAbility;

export function findNearestGhost(playerPos, ghosts) {
  if (!playerPos || !Array.isArray(ghosts) || ghosts.length === 0) return null;
  let bestGhost = null;
  let bestDist = Infinity;

  for (const ghost of ghosts) {
    const pos = ghost.getRenderPosition ? ghost.getRenderPosition() : ghost;
    const dist = Math.hypot(playerPos.row - pos.row, playerPos.col - pos.col);
    if (dist < bestDist) {
      bestDist = dist;
      bestGhost = ghost;
    }
  }

  return bestGhost ? { ghost: bestGhost, distance: bestDist } : null;
}
