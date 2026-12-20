import test from 'node:test';
import assert from 'node:assert/strict';
import { cyclePreviewIndex } from './gachaPreviewData.js';

test('cycles from the last preview back to the first', () => {
  assert.equal(cyclePreviewIndex(3, 1, 4), 0);
});

test('cycles from the first preview back to the last', () => {
  assert.equal(cyclePreviewIndex(0, -1, 4), 3);
});

test('returns the first index when there are no previews', () => {
  assert.equal(cyclePreviewIndex(0, 1, 0), 0);
});
