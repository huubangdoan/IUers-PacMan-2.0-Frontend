# IUers Pac-Man 2.0 — Frontend

A full-stack Pac-Man web game featuring four maze modes, special fruit power-ups, a skin Gacha system, and live leaderboards. Built with **React 18**, **Vite**, and **HTML5 Canvas 2D**, synchronized in real time over **WebSocket** with the Spring Boot backend (`IUers-PacMan-2.0-Backend`).

![Development Toolkit & Tech Stack](./docs/images/tech-toolkit.png)

---

## 1. Key Features

- **4 Maze Modes (21×21)**:
  - **Classic (`classic`)**: Standard maze (`253` walkable tiles, `188` walls), `20%` random ghost move ratio.
  - **Fog Maze (`fog`)**: Limits visibility to a `130 px` circular radius around Pac-Man, `8%` random ghost move ratio.
  - **Chao Tiles (`chaotiles`)**: Adds `21` special tiles — Teleport (`7`), Death Trap (`8`), and WallHack (`9`).
  - **Map Mix (`mix`)**: Combines **Chao Tiles** mechanics with the **Fog Maze** (`130 px` visibility mask).
- **6 Fruit Power-Ups**:
  - **Apple**: `+200` points; makes ghosts edible for 5 seconds.
  - **Chilli**: Increases Pac-Man movement speed by `1.5x` for 5 seconds.
  - **Watermelon**: Freezes all ghosts for 5 seconds.
  - **Durian**: Teleports the nearest ghost to the open tile farthest from Pac-Man (Manhattan distance).
  - **Kiwi**: Disguises Pac-Man as a ghost for 5 seconds.
  - **Dragon Fruit**: Repels nearby ghosts (`Manhattan <= 3`) for 5 seconds.
- **Accounts, Gacha & Leaderboards**: JWT login/registration, 1x/10x/100x skin Gacha rolls (with Rare/Epic pity rules), skin inventory, and per-map/mode leaderboards.

![Four 21x21 Maze Modes](./docs/images/four-maps.png)

![Active Fruit Power-Ups and Gameplay](./docs/images/gameplay-powerups.png)

![Live Web UI Screens](./docs/images/ui-screens.png)

---

## 2. Data Structures & Algorithms (DSA)

Full complexity analysis and empirical benchmarks are documented in [DSA_BENCHMARK.md](./DSA_BENCHMARK.md) and [IUers_PacMan_2.0_DSA_Technical_Report.docx](./IUers_PacMan_2.0_DSA_Technical_Report.docx).

![Full-Stack DSA Architecture](./docs/images/dsa-architecture.png)

| Component | Source File | DSA Applied | Time Complexity |
| --- | --- | --- | --- |
| Render Layer Queue | `src/utils/PriorityQueue.js`, `src/game/buildRenderQueue.js` | Binary Min-Heap + `order` counter (FIFO tie-break) | `O(log n)` enqueue/dequeue, `O(1)` peek |
| BFS Frontier Queue | `src/utils/Queue.js` | Head-pointer FIFO Queue (avoids `Array.shift()`) | `O(1)` amortized |
| Navigation Stack | `src/utils/Stack.js`, `src/App.jsx` | LIFO Stack for route history | `O(1)` push/pop/peek |
| Ghost AI Pathfinding | `src/game/engine/GhostMovementStrategy.js` | BFS (`Queue` + `Set` + `firstStep Map`), Pinky/Inky intercept, Greedy/Flee Manhattan, Weighted hybrid | `O(R × C)` BFS / `O(1)` Greedy & Flee |
| Durian Teleport Scan | `src/game/fruitGameplay.js` | Linear grid scan + `Set` excluding ghost cells | `O(R × C + K)` |
| Dot State & Rendering | `src/game/features/DotFeature.js`, `src/game/rendering/GameRenderer.js` | `Set("row:col")` + 2 offscreen canvases (`backgroundCanvas`, `dotsCanvas`) | `O(1)` average |
| Game Lifecycle & Sync | `src/game/engine/GameStateMachine.js`, `src/game/engine/MoveBatcher.js` | 5-state Finite State Machine + Move Batching (`150 ms`) | `O(1)` state transition |

---

## 3. Setup & Running

### Prerequisites
- **Node.js** >= 18 (tested on `v24.22.3`)
- **Backend** Spring Boot server running at `http://localhost:8080` (`/api` and `/ws` are proxied via `vite.config.js`)

### Commands

```bash
# Install dependencies
npm install

# Start development server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint
```

---

## 4. Testing & Benchmarking

```bash
# Run all 37 unit tests (node --test)
npm test

# Run DSA benchmarks and export results to DSA_BENCHMARK.md
npm run benchmark
```

![DSA Performance Benchmarks](./docs/images/dsa-benchmarks.png)

---

## 5. Project Structure

```text
src/
├── assets/          # Character, ghost, fruit, wall sprites, and team avatars
├── components/      # Shared UI, HUD, AuthModal, GameCanvas, GameEndScreen
├── game/
│   ├── contracts/   # GameMode and MapDefinition validators
│   ├── data/        # 4 maze definitions (map1, fogMap, chaoMap, mixMap) & modes
│   ├── engine/      # PacmanGame, Ghost, PacmanPlayer, GhostMovementStrategy, GameSocket, StateMachine
│   ├── features/    # DotFeature, PlayerSpeedFeature, FeatureManager
│   └── rendering/   # GameRenderer (Canvas 2D + offscreen cache + Fog-of-War)
├── pages/           # Home, Login, Register, GameMenu, MapSelectPage, GachaPage, GamePage, AboutUs, ContactUs
├── services/        # REST API clients (axios), leaderboard, gacha, score helpers
└── utils/           # PriorityQueue (Min-Heap), Queue (head-pointer), Stack
scripts/
└── dsa-benchmark.mjs  # DSA performance benchmark & baseline comparison suite
```

---

## 6. Team Members

- **Hữu Bằng** — Project Manager
- **Việt Nhật** — Backend
- **Huyền Trang** — Backend
- **Ngọc Quyền** — Frontend
- **Phương Châu** — Frontend
