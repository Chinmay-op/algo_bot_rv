# Track B Tasks — Fibanshu (Interface & Experience)

Work through these in order. Build entirely against the fixture files in
Task 1 — you should never be blocked waiting on Chinmay.

⚠️ Use the **exact** fixture JSON in Task 1 — Chinmay is building against
byte-identical copies of these same two files. If either of you improvises
different fixture content, integration will produce mismatched grids/paths.

---

### Task 1 — Setup, fixtures & app shell (0–8 min)

- [ ] Scaffold the React + Vite app (`npm create vite`), install, confirm it runs.
- [ ] Create `fixtures/sampleArenaEasy.json` with **exactly** this content:

```json
{
  "id": "fixture-easy-001",
  "arenaType": "maze",
  "difficulty": "easy",
  "dimensions": { "rows": 6, "cols": 6 },
  "cellSize": 32,
  "start": { "row": 0, "col": 0 },
  "goal": { "row": 5, "col": 5 },
  "grid": [
    [0, 0, 1, 0, 0, 0],
    [1, 0, 1, 0, 1, 0],
    [0, 0, 0, 0, 1, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 0]
  ],
  "obstacles": [],
  "metadata": {
    "generatedFromPrompt": "fixture — easy maze",
    "theme": "maze",
    "seed": 1,
    "createdAt": "2026-08-06T10:00:00Z",
    "source": "fallback"
  }
}
```

- [ ] Create `fixtures/sampleTrace.json` with **exactly** this content:

```json
{
  "success": true,
  "path": [
    { "row": 0, "col": 0 }, { "row": 0, "col": 1 }, { "row": 1, "col": 1 },
    { "row": 2, "col": 1 }, { "row": 2, "col": 2 }, { "row": 2, "col": 3 },
    { "row": 1, "col": 3 }, { "row": 0, "col": 3 }, { "row": 0, "col": 4 },
    { "row": 0, "col": 5 }, { "row": 1, "col": 5 }, { "row": 2, "col": 5 },
    { "row": 3, "col": 5 }, { "row": 4, "col": 5 }, { "row": 5, "col": 5 }
  ],
  "visitedOrder": [
    { "row": 0, "col": 0 }, { "row": 0, "col": 1 }, { "row": 1, "col": 1 },
    { "row": 2, "col": 1 }, { "row": 2, "col": 0 }, { "row": 2, "col": 2 },
    { "row": 2, "col": 3 }, { "row": 1, "col": 3 }, { "row": 0, "col": 3 },
    { "row": 0, "col": 4 }, { "row": 0, "col": 5 }, { "row": 1, "col": 5 },
    { "row": 2, "col": 5 }, { "row": 3, "col": 5 }, { "row": 4, "col": 5 },
    { "row": 5, "col": 5 }
  ],
  "stats": {
    "stepsTaken": 14,
    "cellsExplored": 16,
    "pathLength": 15,
    "success": true,
    "algorithmOrStrategyUsed": "bfs",
    "elapsedSimTimeMs": 3000
  }
}
```

- [ ] Build `SimulationContext.jsx`: the state shape + reducer from your PRD Section 5, loading `arena` and `trace` from the two fixture files above as the initial state.

---

### Task 2 — PromptInput + DifficultySelector (8–16 min)

- [ ] `PromptInput.jsx`: free-text field + 3–4 clickable example prompt chips (maze, warehouse, rescue, "hard maze with dead ends"), a Generate button, loading/error state. Wire it to dispatch into context (`prompt`, `arenaStatus`) — no real call yet, it can just simulate a brief loading state and re-set the fixture arena.
- [ ] `DifficultySelector.jsx`: Easy/Medium/Hard toggle, dispatches `difficulty` into context.

---

### Task 3 — ArenaRenderer (16–28 min)

- [ ] Render `arena` from context as a CSS Grid, `gridTemplateColumns/Rows` sized from `dimensions`.
- [ ] Map each `grid[row][col]` value to a class: `0 → .cell-open`, `1 → .cell-wall`, `2 → .cell-obstacle`.
- [ ] Add `.cell-start` / `.cell-goal` overlay classes on top of the base type.
- [ ] Re-renders correctly whenever `arena` in context changes (test by swapping in a second hand-made fixture arena of a different size).

---

### Task 4 — AlgorithmSelector + catalog (28–36 min)

- [ ] `algorithmCatalog.js`: static config array — one entry per algorithm with a one-line explanation, "best for," and "why choose this." Cover BFS and DFS at minimum (A*/Dijkstra entries are cheap to add later — see stretch goals).
- [ ] `AlgorithmSelector.jsx`: card UI rendered from the catalog. Clicking a card sets `strategy = { type: 'built-in', algorithm: '<chosen>' }` directly in context — no AI call, no loading state needed for this path.
- [ ] Include a toggle/tab to switch to the custom-strategy input (built in Task 6).

---

### Task 5 — RobotSprite + SimulationControls (36–48 min)

- [ ] `RobotSprite.jsx`: absolutely positioned over the grid, computes `transform: translate(x, y)` from `row/col × cellSize` for the cell at `trace.path[currentStepIndex]`. CSS transition on `transform` for smooth movement.
- [ ] `SimulationControls.jsx`: Play/Pause/Reset buttons + a speed slider, driving `currentStepIndex` and `simStatus` in context via an interval timer. No recomputation ever happens here — this is pure playback of the existing `trace.path` array.
- [ ] Test against the fixture trace: confirm the robot visibly moves the full 15-cell path smoothly, Pause stops it in place, Reset returns to step 0, and the speed slider changes playback rate.

---

### Task 6 — StatsPanel + CustomStrategyInput (48–58 min)

- [ ] `StatsPanel.jsx`: renders `trace.stats` (steps taken, cells explored, path length, success/failure, algorithm used, elapsed time) in a readable summary.
- [ ] `CustomStrategyInput.jsx`: free-text field + Interpret button. For now, hardcode two test responses to build against — one `valid: true` strategy object and one `valid: false` with a `validationMessage` — so you can build and verify both UI states without a real AI call.
- [ ] On `valid: false`, show the message inline and make sure the Start Simulation control is disabled/blocked until resubmission.

---

### Task 7 — ErrorBanner, LoadingIndicator, polish (58–60 min)

- [ ] Small shared `ErrorBanner.jsx` / `LoadingIndicator.jsx` components, used anywhere `arenaStatus`/`strategyStatus` is `'loading'` or `'error'`.
- [ ] Quick visual pass — this is intentionally the shortest task; don't let it eat time from Tasks 1–6.

---

## Stretch goals (only if you finish early — don't skip ahead of the core list)

- [ ] Add A*/Dijkstra entries to `algorithmCatalog.js` (pure static data — safe to add even if Chinmay hasn't built those algorithms yet; the cards just won't do anything until his engine supports them).
- [ ] Visited-cell shading: shade `visitedOrder` cells up to the current step with a low-opacity overlay during animation.
- [ ] Visual polish pass on spacing/typography.

## Handoff checklist

Before the integration step, confirm every box in your `PRD.md` Section 8
("Definition of done") is checked, and that you can click through the full
flow — prompt → arena render → pick algorithm → simulate → stats — using
only the fixture files, with zero console errors.
