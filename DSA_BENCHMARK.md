# Tóm tắt DSA & Benchmark — IUers Pac-Man 2.0 Frontend

## 1. Tóm tắt Cấu trúc dữ liệu & Thuật toán (DSA) trong Project

### 1.1. Cấu trúc dữ liệu tự cài đặt (`src/utils/`)
- **`PriorityQueue` (`src/utils/PriorityQueue.js`)**: Hàng đợi ưu tiên cài đặt bằng **Binary Min-Heap** lưu trên mảng, kèm biến `counter` (`order`) để giữ tính ổn định (FIFO khi cùng `priority`). Dùng trong `buildRenderQueue` (`src/game/buildRenderQueue.js`) để sắp xếp thứ tự render theo `layer`.
- **`Queue` (`src/utils/Queue.js`)**: Hàng đợi FIFO dùng con trỏ đầu `head` thay vì `Array.shift()`, giúp `dequeue()` đạt `O(1)`. Dùng trong `BfsChaseStrategy` (`src/game/engine/GhostMovementStrategy.js`).
- **`Stack` (`src/utils/Stack.js`)**: Ngăn xếp LIFO dùng mảng (`push`, `pop`, `peek` đều `O(1)`).

### 1.2. Thuật toán tìm đường & Di chuyển Ghost (`src/game/engine/GhostMovementStrategy.js`)
- **`BfsChaseStrategy`**: Thuật toán **Breadth-First Search (BFS)** trên lưới 2D (`MAP_1` kích thước 21×21 = 441 ô), kết hợp `Queue`, `Set` (đánh dấu ô đã thăm) và `Map` (lưu bước đi đầu tiên `firstStep`) để tìm đường đi ngắn nhất tới Pac-Man.
- **`GreedyChaseStrategy`**: Thuật toán tham lam chọn ô lân cận (tối đa 4 hướng) có khoảng cách **Manhattan** nhỏ nhất tới Pac-Man.
- **`FleeMovementStrategy`**: Thuật toán tham lam chọn ô lân cận có khoảng cách **Manhattan** lớn nhất để chạy trốn (khi có hiệu ứng đẩy lùi `repel`).
- **`RandomMoveStrategy`**: Chọn ngẫu nhiên một ô hợp lệ (ưu tiên không quay đầu ngược hướng hiện tại).
- **`WeightedGhostStrategy`**: Chiến lược lai có trọng số (mặc định 70% `RandomMoveStrategy`, 30% `BfsChaseStrategy` trong `EntityFactory.js`) để cân bằng độ khó và chi phí CPU mỗi frame.

### 1.3. Thuật toán trên lưới & Tra cứu trạng thái
- **`getFarthestOpenCell` (`src/game/fruitGameplay.js`)**: Duyệt tuyến tính toàn bộ lưới `R × C` kết hợp `Set` các ô bị loại trừ để tìm ô trống xa Pac-Man nhất theo khoảng cách Manhattan (dùng cho hiệu ứng trái Durian).
- **`Set` / `Map` tra cứu trạng thái (`DotFeature.js`, `GameRenderer.js`)**: Lưu tọa độ dạng `"row:col"` trong `Set` để kiểm tra/cập nhật dot đã ăn trong `O(1)`.

---

## 2. Kết quả Benchmark

Môi trường chạy: Node.js v24.22.3 (win32 x64), lưới chuẩn `MAP_1` (21×21).

| Tên DSA | Time Complexity | Số mẫu | Thời gian chạy thực tế | So sánh giữa các method với nhau |
| --- | --- | ---: | ---: | --- |
| PriorityQueue.enqueue (Min-Heap) | `O(log n)` | 5,000 | 1.877 ms (375.5 ns/op) | 278.2x nhanh hơn Array.push + sort |
| PriorityQueue.dequeue (Min-Heap) | `O(log n)` | 5,000 | 2.246 ms (449.2 ns/op) | 1.20x chậm hơn enqueue |
| PriorityQueue.peek | `O(1)` | 5,000 | 0.015 ms (3.1 ns/op) | 146.8x nhanh hơn dequeue |
| Baseline: Array.push + sort (đối chứng) | `O(n log n) / lần chèn` | 5,000 | 522.347 ms (104.469 µs/op) | 278.2x chậm hơn PriorityQueue.enqueue |
| Queue (enqueue + dequeue, head-pointer) | `O(1) amortized` | 50,000 | 2.419 ms (48.4 ns/op) | 136.3x nhanh hơn Array.shift |
| Stack (push + pop) | `O(1) amortized` | 50,000 | 2.572 ms (51.4 ns/op) | 1.06x chậm hơn Queue |
| Baseline: Array.push + shift (đối chứng) | `O(n) cho mỗi shift` | 50,000 | 329.622 ms (6.592 µs/op) | 136.3x chậm hơn Queue |
| BfsChaseStrategy.choose (BFS trên lưới 21×21) | `O(V + E) = O(R × C)` | 10,000 | 887.146 ms (88.715 µs/op) | 171.4x chậm hơn GreedyChaseStrategy |
| WeightedGhostStrategy.choose (70% Random / 30% BFS) | `O(1) kỳ vọng / O(R × C) worst` | 10,000 | 260.831 ms (26.083 µs/op) | 3.40x nhanh hơn BfsChaseStrategy |
| GreedyChaseStrategy.choose (Manhattan min) | `O(1) (tối đa 4 hướng)` | 10,000 | 5.177 ms (517.7 ns/op) | 171.4x nhanh hơn BfsChaseStrategy |
| FleeMovementStrategy.choose (Manhattan max) | `O(1) (tối đa 4 hướng)` | 10,000 | 4.003 ms (400.3 ns/op) | 1.29x nhanh hơn GreedyChaseStrategy |
| RandomMoveStrategy.choose | `O(1) (tối đa 4 hướng)` | 10,000 | 2.825 ms (282.5 ns/op) | 1.83x nhanh hơn GreedyChaseStrategy |
| getFarthestOpenCell (Fruit Durian teleport) | `O(R × C + K)` | 10,000 | 295.211 ms (29.521 µs/op) | 3.01x nhanh hơn BfsChaseStrategy (duyệt lưới không dùng Queue) |
| Set.has (DotFeature / GameRenderer) | `O(1) trung bình` | 50,000 | 0.588 ms (11.8 ns/op) | 59.1x nhanh hơn Array.includes (K=200) |
| Baseline: Array.includes (K=200, đối chứng) | `O(K)` | 50,000 | 34.738 ms (694.8 ns/op) | 59.1x chậm hơn Set.has |

---

## 3. Nhận xét chính
1. **`Queue` (head-pointer) vs `Array.shift`**: Nhờ giữ chỉ số `head` thay vì dịch chuyển toàn bộ mảng, `Queue` nhanh hơn vượt trội so với `Array.shift` khi số phần tử lớn.
2. **`PriorityQueue` (Min-Heap) vs `Array.sort`**: Với tập dữ liệu động, Min-Heap `O(log n)` tránh được chi phí sắp xếp lại toàn bộ mảng `O(n log n)` ở mỗi lần chèn.
3. **`BfsChaseStrategy` vs các chiến lược `O(1)`**: BFS đảm bảo đường đi ngắn nhất trên mê cung nhưng tốn thời gian hơn đáng kể so với `GreedyChaseStrategy`, `FleeMovementStrategy` hay `RandomMoveStrategy`. Do đó `WeightedGhostStrategy` (chỉ chạy BFS 30% số lần) giảm tải rõ rệt mà vẫn giữ được hành vi đuổi bắt thông minh.
4. **`Set.has` vs `Array.includes`**: Dùng `Set` cho `collected` dots giúp kiểm tra va chạm/render giữ ở mức `O(1)` thay vì `O(K)` khi số dot tăng lên.

*Tạo tự động bởi `npm run benchmark` (`scripts/dsa-benchmark.mjs`).*
