import test from 'node:test';
import assert from 'node:assert/strict';
import { getAuthoritativeFinishMessage } from './fruitEffectsState.js';

test('a saved FINISHED message refreshes for both wins and losses', () => {
  for (const result of ['WON', 'LOST']) {
    assert.equal(
      getAuthoritativeFinishMessage({
        type: 'FINISHED',
        saved: true,
        result,
        durationSeconds: 83,
      }).kind,
      'success'
    );
  }
});

test('an unsaved FINISHED message does not claim a saved result', () => {
  assert.equal(
    getAuthoritativeFinishMessage({ type: 'FINISHED', saved: false }).kind,
    'error'
  );
});
