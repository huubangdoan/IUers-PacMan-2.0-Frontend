import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import PriorityQueue from '../src/utils/PriorityQueue.js';
import Queue from '../src/utils/Queue.js';
import Stack from '../src/utils/Stack.js';
import {
  BfsChaseStrategy,
  FleeMovementStrategy,
  GreedyChaseStrategy,
  RandomMoveStrategy,
  WeightedGhostStrategy,
} from '../src/game/engine/GhostMovementStrategy.js';
import { getFarthestOpenCell } from '../src/game/features/fruitGameplay.js';
import { MAP_1 } from '../src/game/data/benchmarkMap1.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '..', 'DSA_BENCHMARK.md');

function measure(fn, warmupRuns = 5) {
  for (let i = 0; i < warmupRuns; i += 1) fn();
  const start = performance.now();
  fn();
  return performance.now() - start;
}

function formatMs(ms) {
  return `${ms.toFixed(3)} ms`;
}

function formatPerOp(ms, samples) {
  const us = (ms * 1000) / samples;
  return us < 1 ? `${(us * 1000).toFixed(1)} ns/op` : `${us.toFixed(3)} µs/op`;
}

function ratioText(baseMs, targetMs, targetLabel) {
  if (targetMs <= 0) return `Baseline`;
  const ratio = baseMs / targetMs;
  if (ratio >= 1.05) return `${ratio.toFixed(2)}x chậm hơn ${targetLabel}`;
  if (ratio <= 0.95) return `${(1 / ratio).toFixed(2)}x nhanh hơn ${targetLabel}`;
  return `Tương đương ${targetLabel}`;
}

export function runBenchmarks(scale = 1) {
  const rows = [];

  // 1. PriorityQueue (Min-Heap) vs Naive Array.sort
  const pqSamples = Math.max(100, Math.round(5_000 * scale));
  const priorities = Array.from({ length: pqSamples }, () => Math.floor(Math.random() * 1000));

  const pqEnqueueMs = measure(() => {
    const pq = new PriorityQueue();
    for (let i = 0; i < pqSamples; i += 1) pq.enqueue(i, priorities[i]);
  }, 3);

  const pqDequeueMs = measure(() => {
    const pq = new PriorityQueue();
    for (let i = 0; i < pqSamples; i += 1) pq.enqueue(i, priorities[i]);
    const start = performance.now();
    while (!pq.isEmpty()) pq.dequeue();
    return performance.now() - start;
  }, 3);

  // Measure dequeue isolated from enqueue
  const pqDequeueIsolatedMs = (() => {
    let total = 0;
    const runs = 5;
    for (let r = 0; r < runs; r += 1) {
      const pq = new PriorityQueue();
      for (let i = 0; i < pqSamples; i += 1) pq.enqueue(i, priorities[i]);
      const t0 = performance.now();
      while (!pq.isEmpty()) pq.dequeue();
      total += performance.now() - t0;
    }
    return total / runs;
  })();

  const pqPeekMs = (() => {
    const pq = new PriorityQueue();
    for (let i = 0; i < pqSamples; i += 1) pq.enqueue(i, priorities[i]);
    return measure(() => {
      for (let i = 0; i < pqSamples; i += 1) pq.peek();
    });
  })();

  const naiveSortEnqueueMs = measure(() => {
    const arr = [];
    for (let i = 0; i < pqSamples; i += 1) {
      arr.push({ item: i, priority: priorities[i] });
      arr.sort((a, b) => a.priority - b.priority);
    }
  }, 1);

  rows.push({
    name: 'PriorityQueue.enqueue (Min-Heap)',
    complexity: 'O(log n)',
    samples: pqSamples,
    timeMs: pqEnqueueMs,
    comparison: `${(naiveSortEnqueueMs / pqEnqueueMs).toFixed(1)}x nhanh hơn Array.push + sort`,
  });
  rows.push({
    name: 'PriorityQueue.dequeue (Min-Heap)',
    complexity: 'O(log n)',
    samples: pqSamples,
    timeMs: pqDequeueIsolatedMs,
    comparison: ratioText(pqDequeueIsolatedMs, pqEnqueueMs, 'enqueue'),
  });
  rows.push({
    name: 'PriorityQueue.peek',
    complexity: 'O(1)',
    samples: pqSamples,
    timeMs: pqPeekMs,
    comparison: `${(pqDequeueIsolatedMs / Math.max(pqPeekMs, 0.0001)).toFixed(1)}x nhanh hơn dequeue`,
  });
  rows.push({
    name: 'Baseline: Array.push + sort (đối chứng)',
    complexity: 'O(n log n) / lần chèn',
    samples: pqSamples,
    timeMs: naiveSortEnqueueMs,
    comparison: `${(naiveSortEnqueueMs / pqEnqueueMs).toFixed(1)}x chậm hơn PriorityQueue.enqueue`,
  });

  // 2. Queue (head-pointer) vs Array.shift vs Stack
  const qsSamples = Math.max(500, Math.round(50_000 * scale));
  const queueMs = measure(() => {
    const q = new Queue();
    for (let i = 0; i < qsSamples; i += 1) q.enqueue(i);
    while (!q.isEmpty()) q.dequeue();
  });

  const arrayShiftMs = measure(() => {
    const arr = [];
    for (let i = 0; i < qsSamples; i += 1) arr.push(i);
    while (arr.length > 0) arr.shift();
  }, 2);

  const stackMs = measure(() => {
    const s = new Stack();
    for (let i = 0; i < qsSamples; i += 1) s.push(i);
    while (!s.isEmpty()) s.pop();
  });

  rows.push({
    name: 'Queue (enqueue + dequeue, head-pointer)',
    complexity: 'O(1) amortized',
    samples: qsSamples,
    timeMs: queueMs,
    comparison: `${(arrayShiftMs / queueMs).toFixed(1)}x nhanh hơn Array.shift`,
  });
  rows.push({
    name: 'Stack (push + pop)',
    complexity: 'O(1) amortized',
    samples: qsSamples,
    timeMs: stackMs,
    comparison: ratioText(stackMs, queueMs, 'Queue'),
  });
  rows.push({
    name: 'Baseline: Array.push + shift (đối chứng)',
    complexity: 'O(n) cho mỗi shift',
    samples: qsSamples,
    timeMs: arrayShiftMs,
    comparison: `${(arrayShiftMs / queueMs).toFixed(1)}x chậm hơn Queue`,
  });

  // 3. Ghost Movement Strategies on MAP_1 (21x21)
  const ghostSamples = Math.max(100, Math.round(10_000 * scale));
  const ghost = { row: 1, col: 9, direction: 'left' };
  const player = { row: 10, col: 10 };

  const bfs = new BfsChaseStrategy();
  const greedy = new GreedyChaseStrategy();
  const flee = new FleeMovementStrategy();
  const random = new RandomMoveStrategy();
  const weighted = new WeightedGhostStrategy({ random, chase: bfs, randomChance: 0.7 });

  const bfsMs = measure(() => {
    for (let i = 0; i < ghostSamples; i += 1) bfs.choose(ghost, player, MAP_1);
  });
  const weightedMs = measure(() => {
    for (let i = 0; i < ghostSamples; i += 1) weighted.choose(ghost, player, MAP_1);
  });
  const greedyMs = measure(() => {
    for (let i = 0; i < ghostSamples; i += 1) greedy.choose(ghost, player, MAP_1);
  });
  const fleeMs = measure(() => {
    for (let i = 0; i < ghostSamples; i += 1) flee.choose(ghost, player, MAP_1);
  });
  const randomMs = measure(() => {
    for (let i = 0; i < ghostSamples; i += 1) random.choose(ghost, player, MAP_1);
  });

  rows.push({
    name: 'BfsChaseStrategy.choose (BFS trên lưới 21×21)',
    complexity: 'O(V + E) = O(R × C)',
    samples: ghostSamples,
    timeMs: bfsMs,
    comparison: `${(bfsMs / greedyMs).toFixed(1)}x chậm hơn GreedyChaseStrategy`,
  });
  rows.push({
    name: 'WeightedGhostStrategy.choose (70% Random / 30% BFS)',
    complexity: 'O(1) kỳ vọng / O(R × C) worst',
    samples: ghostSamples,
    timeMs: weightedMs,
    comparison: `${(bfsMs / weightedMs).toFixed(2)}x nhanh hơn BfsChaseStrategy`,
  });
  rows.push({
    name: 'GreedyChaseStrategy.choose (Manhattan min)',
    complexity: 'O(1) (tối đa 4 hướng)',
    samples: ghostSamples,
    timeMs: greedyMs,
    comparison: `${(bfsMs / greedyMs).toFixed(1)}x nhanh hơn BfsChaseStrategy`,
  });
  rows.push({
    name: 'FleeMovementStrategy.choose (Manhattan max)',
    complexity: 'O(1) (tối đa 4 hướng)',
    samples: ghostSamples,
    timeMs: fleeMs,
    comparison: ratioText(fleeMs, greedyMs, 'GreedyChaseStrategy'),
  });
  rows.push({
    name: 'RandomMoveStrategy.choose',
    complexity: 'O(1) (tối đa 4 hướng)',
    samples: ghostSamples,
    timeMs: randomMs,
    comparison: ratioText(randomMs, greedyMs, 'GreedyChaseStrategy'),
  });

  // 4. Grid Scan & Set vs Array Lookup
  const farthestSamples = Math.max(100, Math.round(10_000 * scale));
  const excluded = [
    { row: 1, col: 9 },
    { row: 1, col: 11 },
    { row: 19, col: 9 },
    { row: 19, col: 11 },
  ];
  const farthestMs = measure(() => {
    for (let i = 0; i < farthestSamples; i += 1) {
      getFarthestOpenCell(MAP_1, player, excluded);
    }
  });

  const lookupSamples = Math.max(500, Math.round(50_000 * scale));
  const collectedKeys = Array.from({ length: 200 }, (_, i) => `${Math.floor(i / 20)}:${i % 20}`);
  const collectedSet = new Set(collectedKeys);
  const queryKeys = Array.from({ length: lookupSamples }, (_, i) => `${(i % 21)}:${(i * 7) % 21}`);

  const setLookupMs = measure(() => {
    let hits = 0;
    for (let i = 0; i < lookupSamples; i += 1) {
      if (collectedSet.has(queryKeys[i])) hits += 1;
    }
    return hits;
  });

  const arrayLookupMs = measure(() => {
    let hits = 0;
    for (let i = 0; i < lookupSamples; i += 1) {
      if (collectedKeys.includes(queryKeys[i])) hits += 1;
    }
    return hits;
  });

  rows.push({
    name: 'getFarthestOpenCell (Fruit Durian teleport)',
    complexity: 'O(R × C + K)',
    samples: farthestSamples,
    timeMs: farthestMs,
    comparison: `${(bfsMs / farthestMs).toFixed(2)}x nhanh hơn BfsChaseStrategy (duyệt lưới không dùng Queue)`,
  });
  rows.push({
    name: 'Set.has (DotFeature / GameRenderer)',
    complexity: 'O(1) trung bình',
    samples: lookupSamples,
    timeMs: setLookupMs,
    comparison: `${(arrayLookupMs / setLookupMs).toFixed(1)}x nhanh hơn Array.includes (K=200)`,
  });
  rows.push({
    name: 'Baseline: Array.includes (K=200, đối chứng)',
    complexity: 'O(K)',
    samples: lookupSamples,
    timeMs: arrayLookupMs,
    comparison: `${(arrayLookupMs / setLookupMs).toFixed(1)}x chậm hơn Set.has`,
  });

  return rows;
}

export function buildMarkdown(rows) {
  const tableRows = rows
    .map(
      (r) =>
        `| ${r.name} | \`${r.complexity}\` | ${r.samples.toLocaleString('en-US')} | ${formatMs(r.timeMs)} (${formatPerOp(r.timeMs, r.samples)}) | ${r.comparison} |`,
    )
    .join('\n');

  return `# Tóm tắt DSA & Benchmark — IUers Pac-Man 2.0 Frontend

## 1. Tóm tắt Cấu trúc dữ liệu & Thuật toán (DSA) trong Project

### 1.1. Cấu trúc dữ liệu tự cài đặt (\`src/utils/\`)
- **\`PriorityQueue\` (\`src/utils/PriorityQueue.js\`)**: Hàng đợi ưu tiên cài đặt bằng **Binary Min-Heap** lưu trên mảng, kèm biến \`counter\` (\`order\`) để giữ tính ổn định (FIFO khi cùng \`priority\`). Dùng trong \`buildRenderQueue\` (\`src/game/buildRenderQueue.js\`) để sắp xếp thứ tự render theo \`layer\`.
- **\`Queue\` (\`src/utils/Queue.js\`)**: Hàng đợi FIFO dùng con trỏ đầu \`head\` thay vì \`Array.shift()\`, giúp \`dequeue()\` đạt \`O(1)\`. Dùng trong \`BfsChaseStrategy\` (\`src/game/engine/GhostMovementStrategy.js\`).
- **\`Stack\` (\`src/utils/Stack.js\`)**: Ngăn xếp LIFO dùng mảng (\`push\`, \`pop\`, \`peek\` đều \`O(1)\`).

### 1.2. Thuật toán tìm đường & Di chuyển Ghost (\`src/game/engine/GhostMovementStrategy.js\`)
- **\`BfsChaseStrategy\`**: Thuật toán **Breadth-First Search (BFS)** trên lưới 2D (\`MAP_1\` kích thước 21×21 = 441 ô), kết hợp \`Queue\`, \`Set\` (đánh dấu ô đã thăm) và \`Map\` (lưu bước đi đầu tiên \`firstStep\`) để tìm đường đi ngắn nhất tới Pac-Man.
- **\`GreedyChaseStrategy\`**: Thuật toán tham lam chọn ô lân cận (tối đa 4 hướng) có khoảng cách **Manhattan** nhỏ nhất tới Pac-Man.
- **\`FleeMovementStrategy\`**: Thuật toán tham lam chọn ô lân cận có khoảng cách **Manhattan** lớn nhất để chạy trốn (khi có hiệu ứng đẩy lùi \`repel\`).
- **\`RandomMoveStrategy\`**: Chọn ngẫu nhiên một ô hợp lệ (ưu tiên không quay đầu ngược hướng hiện tại).
- **\`WeightedGhostStrategy\`**: Chiến lược lai có trọng số (mặc định 70% \`RandomMoveStrategy\`, 30% \`BfsChaseStrategy\` trong \`EntityFactory.js\`) để cân bằng độ khó và chi phí CPU mỗi frame.

### 1.3. Thuật toán trên lưới & Tra cứu trạng thái
- **\`getFarthestOpenCell\` (\`src/game/fruitGameplay.js\`)**: Duyệt tuyến tính toàn bộ lưới \`R × C\` kết hợp \`Set\` các ô bị loại trừ để tìm ô trống xa Pac-Man nhất theo khoảng cách Manhattan (dùng cho hiệu ứng trái Durian).
- **\`Set\` / \`Map\` tra cứu trạng thái (\`DotFeature.js\`, \`GameRenderer.js\`)**: Lưu tọa độ dạng \`"row:col"\` trong \`Set\` để kiểm tra/cập nhật dot đã ăn trong \`O(1)\`.

---

## 2. Kết quả Benchmark

Môi trường chạy: Node.js ${process.version} (${process.platform} ${process.arch}), lưới chuẩn \`MAP_1\` (21×21).

| Tên DSA | Time Complexity | Số mẫu | Thời gian chạy thực tế | So sánh giữa các method với nhau |
| --- | --- | ---: | ---: | --- |
${tableRows}

---

## 3. Nhận xét chính
1. **\`Queue\` (head-pointer) vs \`Array.shift\`**: Nhờ giữ chỉ số \`head\` thay vì dịch chuyển toàn bộ mảng, \`Queue\` nhanh hơn vượt trội so với \`Array.shift\` khi số phần tử lớn.
2. **\`PriorityQueue\` (Min-Heap) vs \`Array.sort\`**: Với tập dữ liệu động, Min-Heap \`O(log n)\` tránh được chi phí sắp xếp lại toàn bộ mảng \`O(n log n)\` ở mỗi lần chèn.
3. **\`BfsChaseStrategy\` vs các chiến lược \`O(1)\`**: BFS đảm bảo đường đi ngắn nhất trên mê cung nhưng tốn thời gian hơn đáng kể so với \`GreedyChaseStrategy\`, \`FleeMovementStrategy\` hay \`RandomMoveStrategy\`. Do đó \`WeightedGhostStrategy\` (chỉ chạy BFS 30% số lần) giảm tải rõ rệt mà vẫn giữ được hành vi đuổi bắt thông minh.
4. **\`Set.has\` vs \`Array.includes\`**: Dùng \`Set\` cho \`collected\` dots giúp kiểm tra va chạm/render giữ ở mức \`O(1)\` thay vì \`O(K)\` khi số dot tăng lên.

*Tạo tự động bởi \`npm run benchmark\` (\`scripts/dsa-benchmark.mjs\`).*
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const results = runBenchmarks();
  const markdown = buildMarkdown(results);
  writeFileSync(OUTPUT_PATH, markdown, 'utf8');

  console.log(`Đã xuất benchmark ra ${OUTPUT_PATH}`);
  console.table(
    results.map((r) => ({
      DSA: r.name,
      Complexity: r.complexity,
      Samples: r.samples,
      Time: formatMs(r.timeMs),
      Comparison: r.comparison,
    })),
  );
}
