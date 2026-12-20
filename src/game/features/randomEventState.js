export function isRandomEventActive(event, type, nowMs, serverOffsetMs = 0) {
  const expiresAt = Date.parse(event?.expiresAt ?? '');
  return event?.type === type && Number.isFinite(expiresAt) && nowMs + serverOffsetMs < expiresAt;
}

export function getRandomEventDelay(message, nowMs, serverOffsetMs = 0) {
  const deadlines = [message?.nextRandomEventAt, message?.randomEvent?.expiresAt]
    .map((value) => Date.parse(value ?? ''))
    .filter(Number.isFinite);
  if (!deadlines.length) return null;
  return Math.max(0, Math.min(...deadlines) - nowMs - serverOffsetMs);
}
