# Integration Guide — Read Together, After Both Tracks Are Done

Do this part together, in one room/call. Budget 15–20 minutes.

## Why conflicts should be structurally unlikely

Chinmay only ever wrote inside `services/`, `engine/`, `schema/`,
`fixtures/`. Fibanshu only ever wrote inside `components/`, `context/`,
`styles/`, `config/`, `fixtures/`. The only file either of you might have
touched independently is `App.jsx` — and Fibanshu's version of it should be
thin (composition only, no logic), so there's very little to actually
conflict on.

## Step 1 — Combine the folders

- [ ] Pick one of your two repos as the "real" one (doesn't matter which — folder ownership doesn't overlap).
- [ ] Copy the other person's owned folders in wholesale: `services/`, `engine/`, `schema/` from Chinmay; `components/`, `context/`, `styles/`, `config/` from Fibanshu.
- [ ] If both of you created a `fixtures/` folder, keep either copy — they should be byte-identical per the TASKS.md instructions. If they've drifted, that's worth noticing and discussing, not silently overwriting.

## Step 2 — The one shared edit

In `App.jsx` / `SimulationContext.jsx`, replace the fixture-file imports with
real function calls:

- [ ] `arena` initial state / prompt-submit handler → calls Chinmay's `aiService.generateArena(prompt, difficulty)` instead of loading `fixtures/sampleArenaEasy.json`.
- [ ] Custom strategy submit handler → calls Chinmay's `aiService.interpretStrategy(description, arena)` instead of the hardcoded test responses from Fibanshu's Task 6.
- [ ] "Start Simulation" handler → calls Chinmay's `simulationEngine.run(arena, strategy)` instead of loading `fixtures/sampleTrace.json`.

Whoever finishes their track first can make this swap; the other reviews it
live. This is a known, expected, single-point edit — not a merge conflict.

## Step 3 — Integration test checklist

Run these together, live:

- [ ] Type a real prompt → real AI-generated arena renders correctly.
- [ ] Disconnect network / break the API key → fallback generator kicks in silently, no crash, no user-facing error.
- [ ] Select BFS, then DFS, on the same arena → visibly different traces animate correctly.
- [ ] Enter a clear custom strategy ("always move toward the goal") → valid, animates.
- [ ] Enter a deliberately contradictory strategy → `validationMessage` shown, simulation does not start.
- [ ] Change difficulty and regenerate → grid size/density visibly changes.
- [ ] Reset mid-animation → returns to step 0 cleanly.

## Step 4 — Pre-demo definition of done

- [ ] All of Step 3 passes.
- [ ] App runs from a cold `npm install && npm run dev` with no manual steps beyond setting `.env`.
- [ ] App is demoable with **no** API key set (pure fallback mode) — this is your safety net if the network drops during the actual demo.
- [ ] At least one rehearsed "ambiguous custom strategy" example ready to show the validation UX live.
- [ ] No console errors during a full happy-path run.

## Suggested demo talking points

1. "Watch — I'm not choosing a maze from a list. I'm describing one." → type a prompt live.
2. "Same arena, different brain." → run BFS then DFS on the identical generated grid, contrast the traces.
3. "Now I'll describe *how* the robot should think, in English." → enter a custom strategy, show it execute.
4. "And if I ask for something that doesn't actually make sense…" → enter the rehearsed contradictory strategy, show the AI push back instead of guessing.

## If something's broken and you're low on time

Cut in this order (matches the original PRD's own risk table): visited-cell
shading first, then the speed slider, then A*/Dijkstra cards, then example
prompt chips beyond the first two. Never cut the fallback-generator safety
net (Step 4's "no API key" requirement) — that's what keeps the demo alive
if the network fails in front of an audience.
