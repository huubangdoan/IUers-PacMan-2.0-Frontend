import api from './api';
import { normalizeLeaderboardEntries } from './leaderboardData';

export async function fetchLeaderboard(mapId, modeId, signal) {
  if (typeof mapId !== 'string' || !mapId.trim() || typeof modeId !== 'string' || !modeId.trim()) {
    throw new TypeError('A map and game mode are required to load the leaderboard.');
  }

  const entries = await api.get(`/leaderboards/${encodeURIComponent(mapId)}`, {
    params: { modeId, limit: 10 },
    signal,
  });

  return normalizeLeaderboardEntries(entries);
}
