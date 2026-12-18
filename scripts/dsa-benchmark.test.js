import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMarkdown, runBenchmarks } from './dsa-benchmark.mjs';

test('runBenchmarks returns valid metrics and comparisons for all project DSAs', () => {
  const rows = runBenchmarks(0.05);

  assert.equal(rows.length, 15);
  for (const row of rows) {
    assert.equal(typeof row.name, 'string');
    assert.ok(row.name.length > 0);
    assert.equal(typeof row.complexity, 'string');
    assert.ok(row.samples > 0);
    assert.ok(Number.isFinite(row.timeMs) && row.timeMs >= 0);
    assert.equal(typeof row.comparison, 'string');
    assert.ok(row.comparison.length > 0);
  }
});

test('buildMarkdown formats the 5-column DSA benchmark table', () => {
  const rows = runBenchmarks(0.02);
  const md = buildMarkdown(rows);

  assert.match(
    md,
    /\| Tên DSA \| Time Complexity \| Số mẫu \| Thời gian chạy thực tế \| So sánh giữa các method với nhau \|/,
  );
  for (const row of rows) {
    assert.ok(md.includes(row.name), `Missing row for ${row.name}`);
  }
});
