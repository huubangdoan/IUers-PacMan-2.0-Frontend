export function normalizeTotalScore(payload) {
  const score = payload?.totalScore;

  if (!Number.isSafeInteger(score) || score < 0) {
    throw new TypeError('Inventory response contains an invalid lifetime score.');
  }

  return score;
}
