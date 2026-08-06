# Track A — Logic & Intelligence
### Owner: Chinmay · Time budget: ~60 minutes · No React

---

## 1. What you're building

Two pure-JavaScript capabilities, callable from Node or a scratch script —
no browser, no React, the whole time:

1. **`arena` generator + validator** — turn a prompt + difficulty into a
   schema-valid, guaranteed-solvable 2D grid (with an offline fallback so the
   app never breaks if the AI call fails).
2. **`simulationEngine`** — turn an `arena` + a chosen `strategy` (built-in
   algorithm, or an AI-interpreted natural-language rule set) into a
   `SimulationTrace` — the complete, pre-computed record of the robot's path.

You will never touch `components/`, CSS, or animation. Fibanshu's UI only
ever consumes the `SimulationTrace` object you produce — it doesn't know or
care how you got there.

## 2. Why this matters (context, not your job to build)

The workshop's point is to show that a prompt can generate not just text,
but a structured environment (the arena) *and* executable behavior (the
strategy) — both live, both visibly connected to what's on screen. Your half
is the "intelligence": everything that decides where the robot goes.

## 3. Your folder ownership

```
src/
├── services/
│   ├── aiService.js         # generateArena(), interpretStrategy()
│   └── mockGenerator.js     # deterministic fallback + Fibanshu's dev fixture source
├── engine/
│   ├── simulationEngine.js  # single entry point: run(arena, strategy)
│   ├── strategyInterpreter.js
│   └── algorithms/
│       ├── bfs.js
│       └── dfs.js           # (A*, Dijkstra: stretch goal, see TASKS.md)
├── schema/
│   ├── arenaSchema.js
│   └── strategySchema.js
└── fixtures/
    ├── sampleArenaEasy.json # you create this — see TASKS.md, exact content given
    └── sampleTrace.json     # you create this — see TASKS.md, exact content given
```

Never edit anything under `components/`, `context/`, or `styles/` — that's
Fibanshu's. The only file you might both eventually touch is `App.jsx`, and
only during the joint integration step (see `INTEGRATION-GUIDE.md`), not now.

## 4. Data contracts (memorize these — this is the entire seam)

### 4.1 Arena JSON (your output → Fibanshu's input)

```json
{
  "id": "string (uuid)",
  "arenaType": "maze | warehouse | rescue | line-follow | custom",
  "difficulty": "easy | medium | hard",
  "dimensions": { "rows": 6, "cols": 6 },
  "cellSize": 32,
  "start": { "row": 0, "col": 0 },
  "goal": { "row": 5, "col": 5 },
  "grid": [ [0,0,1,0,0,0], [1,0,1,0,1,0] ],
  "obstacles": [ { "row": 3, "col": 4, "type": "shelf" } ],
  "metadata": {
    "generatedFromPrompt": "Generate a difficult maze with many dead ends",
    "theme": "maze",
    "seed": 482913,
    "createdAt": "2026-08-06T10:00:00Z",
    "source": "ai | fallback"
  }
}
```

**Grid cell codes** (extensible — new codes are additive, never redefine
existing ones): `0` = open path, `1` = wall, `2` = obstacle (theme-specific,
decorative/blocking).

**Validation rules you must enforce in `arenaSchema.js`:**
1. `dimensions.rows/cols` must match the `grid` array's actual shape exactly.
2. `start` and `goal` must be in-bounds and sit on an open (`0`) cell.
3. **Connectivity check:** run a BFS from `start` to `goal`. If no path
   exists, reject the arena and regenerate via `mockGenerator.js` — the user
   must never see a broken/unsolvable arena.
4. Difficulty bounds size: Easy ≤ 8×8, Medium 10×10–14×14, Hard 16×16–20×20.

### 4.2 Strategy JSON (custom-strategy output — yours; built-in strategy — Fibanshu sets it directly from a UI click, no AI call)

```json
{
  "type": "built-in | custom",
  "algorithm": "bfs | dfs | astar | dijkstra",
  "description": "Always keep your left hand on the wall",
  "rules": [
    { "priority": 1, "condition": "wall_on_left_is_open", "action": "turn_left" },
    { "priority": 2, "condition": "front_is_open", "action": "move_forward" },
    { "priority": 3, "condition": "default", "action": "turn_right" }
  ],
  "valid": true,
  "validationMessage": null
}
```

If `valid: false`, `validationMessage` must be a short, specific,
plain-language explanation of exactly what's ambiguous or contradictory
(e.g., "Rule 2 and Rule 4 conflict at a dead end — which should take
priority?"). Never guess or silently resolve a conflict. When `valid: false`,
the simulation must not run — Fibanshu's UI will show your message and let
the user retry.

**Allowed conditions:** `wall_on_left_is_open`, `wall_on_right_is_open`,
`front_is_open`, `front_is_goal`, `cell_visited`, `dead_end`, `default`.
**Allowed actions:** `move_forward`, `turn_left`, `turn_right`,
`turn_around`, `move_to_unvisited_neighbor`, `backtrack`.
`strategySchema.js` must reject anything outside this list.

### 4.3 SimulationTrace (your output → Fibanshu's animation layer)

This is the **only** object Fibanshu's animation code ever sees. It never
sees raw algorithm internals — not your grid-traversal state, not your
priority queue, nothing.

```json
{
  "success": true,
  "path": [ { "row": 0, "col": 0 }, { "row": 0, "col": 1 } ],
  "visitedOrder": [ { "row": 0, "col": 0 }, { "row": 1, "col": 0 } ],
  "stats": {
    "stepsTaken": 24,
    "cellsExplored": 31,
    "pathLength": 24,
    "success": true,
    "algorithmOrStrategyUsed": "bfs",
    "elapsedSimTimeMs": 4800
  }
}
```

## 5. AI prompt specs (use verbatim as your system prompts)

### 5.1 Arena generation

```
You generate a 2D grid arena for a navigation simulation as STRICT JSON
matching this schema exactly: {paste the 4.1 schema above}.

Rules:
- Output ONLY valid JSON. No markdown fences, no commentary, no explanation.
- "grid" must be a 2D array of 0 (open), 1 (wall), or 2 (obstacle).
- dimensions.rows/cols MUST match the grid array's actual shape.
- start and goal MUST be on open (0) cells, and MUST be reachable from one
  another through open cells only.
- Difficulty "{difficulty}" determines size and complexity:
  - easy: 6-8 per side, few dead ends, mostly direct paths.
  - medium: 10-14 per side, several branching dead ends.
  - hard: 16-20 per side, many dead ends, longer forced detours.
- Interpret the theme from the user's prompt (maze / warehouse / rescue /
  other) and set arenaType and obstacles accordingly (e.g., warehouse →
  obstacle type "shelf" in aisles; rescue → obstacle type "hazard").
- Set metadata.generatedFromPrompt to the user's original text verbatim.

User prompt: "{user_prompt}"
Difficulty: "{difficulty}"
```

Include one compact example JSON (a 6×6 easy maze) directly in the system
prompt — this reduces malformed output more reliably than prose alone. Use
low temperature (0–0.3): this is structured generation, not creative writing.

### 5.2 Custom strategy interpretation

```
You convert a user's natural-language robot-navigation strategy into a
structured rule list as STRICT JSON matching this schema: {paste the 4.2
schema above}.

Rules:
- Output ONLY valid JSON, no commentary.
- Each rule has: priority (lower = evaluated first), condition, action.
- Allowed conditions: wall_on_left_is_open, wall_on_right_is_open,
  front_is_open, front_is_goal, cell_visited, dead_end, default.
- Allowed actions: move_forward, turn_left, turn_right, turn_around,
  move_to_unvisited_neighbor, backtrack.
- If the user's instructions are ambiguous, incomplete, or self-contradictory,
  set "valid": false and write a short, specific, plain-language
  "validationMessage" explaining exactly what's unclear and what you need.
  Do NOT guess or silently resolve conflicts.
- If valid, set "valid": true and "validationMessage": null.

User's strategy description: "{user_description}"
```

Keep a rehearsed "bad" example ready for the demo (e.g., "turn left if
possible, otherwise turn left" — a vacuous contradiction).

**Defensive parsing, regardless of prompt compliance:** strip markdown code
fences before `JSON.parse` — models frequently wrap output in ```json fences
despite instructions. Never trust prompt compliance alone for structural
guarantees; `arenaSchema.js` / `strategySchema.js` are the real safety net.

## 6. Explicitly out of scope for this track

Anything touching React, CSS, DOM, or animation timing. If you find yourself
about to write a component, stop — that's Fibanshu's file.

## 7. Definition of done (before you hand off to integration)

- [ ] `mockGenerator.js` produces schema-valid JSON for all three difficulties, zero network calls.
- [ ] `arenaSchema.js` rejects malformed shape AND unreachable start→goal, and repairs via the mock generator.
- [ ] BFS and DFS both export `solve(arena) → SimulationTrace` and produce visibly different traces on the same arena.
- [ ] `simulationEngine.run(arena, strategy)` correctly dispatches built-in vs. custom.
- [ ] `strategyInterpreter.js` has a hard step cap and always terminates.
- [ ] `aiService.js` calls the real AI provider for both capabilities, with fence-stripping and silent fallback to `mockGenerator.js` on any failure.
- [ ] Everything above runs and is testable from plain `node` scripts — no React required.
