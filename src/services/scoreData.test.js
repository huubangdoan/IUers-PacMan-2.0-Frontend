import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTotalScore } from './scoreData.js';

test('normalizes a valid lifetime score', () => {
  assert.equal(normalizeTotalScore({ totalScore: 5200 }), 5200);
});

test('rejects missing, negative, and unsafe lifetime scores', () => {
  for (const payload of [{}, { totalScore: -1 }, { totalScore: Number.MAX_SAFE_INTEGER + 1 }]) {
    assert.throws(() => normalizeTotalScore(payload), TypeError);
  }
});
