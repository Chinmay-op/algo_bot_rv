# Track A Tasks — Chinmay (Logic & Intelligence)

Work through these in order. Everything is pure JavaScript — test with
`node` or a scratch script, no browser needed until integration.

⚠️ Use the **exact** fixture JSON in Task 1 — Fibanshu is building against
byte-identical copies of these same two files. If either of you improvises
different fixture content, integration will produce mismatched grids/paths.

---

### Task 1 — Setup & fixtures (0–8 min)

- [ ] Scaffold your folders: `services/`, `engine/algorithms/`, `schema/`, `fixtures/`.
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

- [ ] Skim your `PRD.md` contracts section once more so the shapes are fresh.

---

### Task 2 — Mock arena generator (8–18 min)

Build `mockGenerator.js`: a deterministic, keyword-based generator, zero
network calls.

- [ ] Takes `(prompt, difficulty)`, returns schema-valid arena JSON (Section 4.1).
- [ ] Keyword-matches theme from the prompt: `maze` / `warehouse` / `rescue`, defaulting to `maze` if nothing matches.
- [ ] Difficulty controls grid size and obstacle/dead-end density per the bounds in your PRD (Easy ≤8×8, Medium 10–14, Hard 16–20).
- [ ] Always produces a start→goal-connected grid (simplest reliable approach: carve a guaranteed path first, then add walls/obstacles around it).
- [ ] Sets `metadata.source: "fallback"`.

---

### Task 3 — Schema validation (18–28 min)

Build `arenaSchema.js` and `strategySchema.js`.

- [ ] `arenaSchema.validate(arena)`: checks shape match, in-bounds start/goal on open cells, and runs a BFS connectivity check start→goal.
- [ ] On any failure, regenerate via `mockGenerator.js` — never surface a broken arena.
- [ ] `strategySchema.validate(strategy)`: rejects any condition/action outside the allow-list in your PRD, regardless of what the AI returned.

---

### Task 4 — BFS + DFS (28–38 min)

- [ ] `algorithms/bfs.js` exports `solve(arena) → SimulationTrace`. Explores layer by layer, guarantees shortest path.
- [ ] `algorithms/dfs.js` exports the same contract. Explores as deep as possible before backtracking — not shortest-path-guaranteed, and should visibly differ from BFS's traversal order on the same arena.
- [ ] Both populate `path`, `visitedOrder`, and `stats` fully per the Section 4.3 contract.

---

### Task 5 — `simulationEngine.js` dispatcher (38–44 min)

- [ ] Single exported function `run(arena, strategy)`.
- [ ] If `strategy.type === 'built-in'`, call the matching algorithm's `solve(arena)`.
- [ ] If `strategy.type === 'custom'`, hand off to `strategyInterpreter.run(arena, strategy.rules)`.
- [ ] This is the only function the rest of the app ever calls to get a trace — keep its signature exactly `run(arena, strategy) → SimulationTrace`.

---

### Task 6 — `strategyInterpreter.js` (44–52 min)

- [ ] Takes a validated `rules` array (already `valid: true` by the time it gets here — this function assumes that, doesn't re-check it).
- [ ] At each position, evaluates rules in `priority` order against local state (walls around the robot, visited set, whether the front cell is the goal), executes the first match.
- [ ] Tracks `visitedOrder` and `path`.
- [ ] **Hard step cap** (e.g., 4× grid area) so a logically-valid-but-inefficient strategy (like wall-following against an unreachable interior) always terminates — mark `success: false` in stats if the cap is hit.
- [ ] Produces the same `SimulationTrace` shape as the built-in algorithms.

---

### Task 7 — `aiService.js` (52–60 min)

- [ ] `generateArena(prompt, difficulty)`: calls your AI provider using the Section 5.1 prompt spec. Strip markdown fences before parsing. Validate via `arenaSchema.js`; on any failure (network, malformed JSON, invalid arena), fall back to `mockGenerator.js` silently — no user-facing error for this path.
- [ ] `interpretStrategy(description, arena)`: calls your AI provider using the Section 5.2 prompt spec. Validate via `strategySchema.js`. On failure, return a `valid: false` strategy object with a plain-language `validationMessage` rather than throwing.
- [ ] Keep the provider call in one small internal helper so both functions share it — swapping providers later means editing one place.

---

## Stretch goals (only if you finish early — don't skip ahead of the core list)

- [ ] `algorithms/astar.js` — BFS + Manhattan-distance heuristic toward goal.
- [ ] `algorithms/dijkstra.js` — like BFS generalized to weighted cells (all weights = 1 here, so behavior mirrors BFS; included for pedagogical contrast).
- [ ] Register either into `simulationEngine.js`'s dispatch — one file + one dispatch line each, nothing else changes.

## Handoff checklist

Before the integration step, confirm every box in your `PRD.md` Section 7
("Definition of done") is checked, and that you can run a full
`mockGenerator → arenaSchema.validate → simulationEngine.run` chain end to
end from a plain Node script without errors.
