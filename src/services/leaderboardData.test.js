import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeLeaderboardEntries } from './leaderboardData.js';

test('normalizes leaderboard rows into the fields used by the HUD', () => {
  const rows = normalizeLeaderboardEntries([
    {
      rank: 1,
      displayName: 'Pac Player',
      score: 420,
      durationSeconds: 62,
      finishedAt: '2026-12-12T00:00:00Z',
    },
  ]);

  assert.deepEqual(rows, [
    { rank: 1, displayName: 'Pac Player', score: 420, durationSeconds: 62 },
  ]);
  assert.deepEqual(normalizeLeaderboardEntries([]), []);
});

test('rejects malformed leaderboard responses rather than showing invalid scores', () => {
  assert.throws(() => normalizeLeaderboardEntries({ data: [] }), TypeError);
  assert.throws(
    () => normalizeLeaderboardEntries([{ rank: 1, displayName: '', score: -1, durationSeconds: 5 }]),
    TypeError,
  );
});
