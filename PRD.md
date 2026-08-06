# Track B — Interface & Experience
### Owner: Fibanshu · Time budget: ~60 minutes · React + CSS only

---

## 1. What you're building

The entire visible app: prompt input, arena rendering, algorithm/strategy
selection UI, robot animation, controls, and stats — all built and testable
against **fixture JSON** (given to you below) so you never have to wait on
Chinmay's real generator or AI calls to make progress.

You will never write pathfinding logic or call an AI provider directly.
Everything you render is either:
- an `arena` JSON object (draw it), or
- a `SimulationTrace` JSON object (play it back, step by step).

You don't need to know how either object was produced.

## 2. Why this matters (context, not your job to build)

The workshop's point is to show a prompt generating both a structured
environment *and* executable behavior, live, visibly connected to what's on
screen. Your half is that visible connection — if the arena or the robot's
movement don't clearly track what was typed or picked, the demo doesn't land,
regardless of how good Chinmay's engine is underneath.

## 3. Your folder ownership

```
src/
├── App.jsx                       # thin composition root — shared touch point at integration, not now
├── context/
│   └── SimulationContext.jsx     # state + reducer (Section 5 below)
├── components/
│   ├── prompt/
│   │   ├── PromptInput.jsx
│   │   └── DifficultySelector.jsx
│   ├── strategy/
│   │   ├── AlgorithmSelector.jsx
│   │   └── CustomStrategyInput.jsx
│   ├── arena/
│   │   ├── ArenaRenderer.jsx
│   │   └── RobotSprite.jsx
│   ├── controls/
│   │   └── SimulationControls.jsx
│   ├── stats/
│   │   └── StatsPanel.jsx
│   └── shared/
│       ├── ErrorBanner.jsx
│       └── LoadingIndicator.jsx
├── config/
│   └── algorithmCatalog.js       # explanation/best-for/why text — static data, single source for AlgorithmSelector
└── fixtures/
    ├── sampleArenaEasy.json      # you create this — see TASKS.md, exact content given
    └── sampleTrace.json          # you create this — see TASKS.md, exact content given
├── styles/
│   ├── global.css
│   └── arena.css
```

Never edit anything under `services/`, `engine/`, or `schema/` — that's
Chinmay's. The only file you might both eventually touch is `App.jsx`, and
only during the joint integration step (see `INTEGRATION-GUIDE.md`), not now.

## 4. Data contracts (memorize these — this is the entire seam)

### 4.1 Arena JSON (Chinmay's output → your input)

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

**Grid cell codes:** `0` = open path, `1` = wall, `2` = obstacle
(theme-specific — style it per `arenaType`, e.g. a shelf icon for warehouse).
You can trust this object is always valid and always solvable by the time
you receive it — Chinmay's schema layer guarantees that. You never need to
defend against a broken grid.

### 4.2 Strategy JSON (what you send when the user submits a custom rule)

```json
{
  "type": "built-in | custom",
  "algorithm": "bfs | dfs | astar | dijkstra",
  "description": "Always keep your left hand on the wall",
  "rules": [ { "priority": 1, "condition": "wall_on_left_is_open", "action": "turn_left" } ],
  "valid": true,
  "validationMessage": null
}
```

For a **built-in** selection, you construct this object yourself directly
from the card the user clicked — `{ type: 'built-in', algorithm: 'bfs' }` —
no AI call needed, no waiting. For a **custom** strategy, you send the raw
text to Chinmay's `interpretStrategy()` and get this full object back. If
`valid: false`, show `validationMessage` inline and do not proceed to
simulation — let the user edit and resubmit.

### 4.3 SimulationTrace (Chinmay's output → your animation input)

This is the **only** object your animation code ever consumes. Don't reach
into any other data structure to animate the robot.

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

## 5. State shape (your `SimulationContext`, React Context + `useReducer`)

```js
{
  // Input state
  prompt: '',
  difficulty: 'medium',           // 'easy' | 'medium' | 'hard'

  // Generation state
  arena: null,                    // arena JSON (4.1) or null
  arenaStatus: 'idle',            // 'idle' | 'loading' | 'ready' | 'error'
  arenaError: null,

  // Strategy state
  strategy: null,                 // strategy object (4.2) or null
  strategyStatus: 'idle',         // 'idle' | 'loading' | 'ready' | 'invalid' | 'error'
  strategyError: null,            // validationMessage, if invalid

  // Simulation state
  trace: null,                    // SimulationTrace (4.3) or null
  simStatus: 'idle',              // 'idle' | 'running' | 'paused' | 'complete'
  currentStepIndex: 0,
  speed: 1,                       // playback multiplier
}
```

This is deliberately flat and serializable — every field is a primitive or
one of the three contracts above. For the whole 60-minute build, `arena` and
`trace` come from your two fixture files, not from a real function call.
Wiring in the real calls happens together at integration time.

## 6. Rendering pipeline (what each component actually does)

1. `ArenaRenderer` reads `arena` from context, renders a CSS Grid sized from
   `dimensions`.
2. Each `grid[row][col]` value maps to a CSS class: `0 → .cell-open`,
   `1 → .cell-wall`, `2 → .cell-obstacle` (obstacle styling driven by
   `arenaType`).
3. `start` and `goal` cells get additional overlay classes (`.cell-start`,
   `.cell-goal`) on top of their base type.
4. `RobotSprite` is absolutely positioned over the grid, computing
   `transform: translate(x, y)` from `row/col × cellSize`. A CSS transition
   on `transform` gives smooth movement between steps.
5. Animation stepping is a simple interval-driven index increment through
   `trace.path`, speed-controlled by `SimulationControls`. **No
   recomputation happens during animation** — it's pure playback of an
   already-computed trace.
6. *(Stretch only)* shading `visitedOrder` cells up to the current step with
   a low-opacity overlay to visualize exploration.

## 7. Explicitly out of scope for this track

Anything touching pathfinding, the AI provider, or JSON schema validation.
If you find yourself about to write a BFS loop or an LLM prompt, stop —
that's Chinmay's file.

## 8. Definition of done (before you hand off to integration)

- [ ] `SimulationContext` holds the exact shape in Section 5, wired to your two fixture files on load.
- [ ] Prompt input + difficulty selector are interactive and update context (even though they don't trigger a real call yet).
- [ ] `ArenaRenderer` correctly draws the fixture arena — walls, open cells, start, goal all visually distinct.
- [ ] Algorithm cards are clickable and set `strategy` in context with no AI call.
- [ ] `RobotSprite` animates smoothly along the fixture trace's `path`, with working Play/Pause/Reset and a speed control.
- [ ] `StatsPanel` renders the fixture trace's `stats`.
- [ ] `CustomStrategyInput` has a working "invalid strategy" state that shows a `validationMessage` and blocks simulation start (you can hardcode a fake invalid response to test this — no real AI call needed yet).
- [ ] No console errors on a full click-through using only fixture data.
