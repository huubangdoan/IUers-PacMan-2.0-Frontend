export function normalizeLeaderboardEntries(payload) {
  if (!Array.isArray(payload)) {
    throw new TypeError('Leaderboard response must be an array.');
  }

  return payload.map((entry) => {
    if (
      !Number.isInteger(entry?.rank)
      || entry.rank < 1
      || typeof entry.displayName !== 'string'
      || !entry.displayName.trim()
      || !Number.isSafeInteger(entry.score)
      || entry.score < 0
      || !Number.isSafeInteger(entry.durationSeconds)
      || entry.durationSeconds < 0
    ) {
      throw new TypeError('Leaderboard response contains an invalid entry.');
    }

    return {
      rank: entry.rank,
      displayName: entry.displayName.trim(),
      score: entry.score,
      durationSeconds: entry.durationSeconds,
    };
  });
}
