import test from 'node:test';
import assert from 'node:assert/strict';
import { getRandomEventDelay, isRandomEventActive } from './randomEventState.js';

test('random speed is active only before its server-adjusted expiry', () => {
  const event = { type: 'SPEED_DOUBLE', expiresAt: new Date(5000).toISOString() };

  assert.equal(isRandomEventActive(event, 'SPEED_DOUBLE', 3000, 1000), true);
  assert.equal(isRandomEventActive(event, 'SPEED_DOUBLE', 4001, 1000), false);
});

test('event timer targets the earlier of event expiry and the next timed event', () => {
  const message = {
    nextRandomEventAt: new Date(20_000).toISOString(),
    randomEvent: { expiresAt: new Date(8_000).toISOString() },
  };

  assert.equal(getRandomEventDelay(message, 5000, 1000), 2000);
  assert.equal(getRandomEventDelay({ nextRandomEventAt: new Date(20_000).toISOString() }, 5000), 15_000);
  assert.equal(getRandomEventDelay({}, 5000), null);
});
