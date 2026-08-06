# Prompt-Driven 2D Navigation Simulator — Two-Developer Build Plan

This package splits the original workshop PRD into two independent, ~1-hour
work packs — one for **Chinmay**, one for **Fibanshu** — so both of you can
build in parallel without blocking each other, then merge into one working app.

## Track assignment (assumed — swap if you'd rather trade)

| Developer | Track | Owns |
|---|---|---|
| **Chinmay** | **A — Logic & Intelligence** | Arena generation, schema validation, pathfinding algorithms, AI service calls, custom-strategy execution. Pure JavaScript, no React. |
| **Fibanshu** | **B — Interface & Experience** | React UI, arena rendering, robot animation, controls, stats panel, custom-strategy UI. No pathfinding/AI logic. |

## The one rule that makes this work

Every navigation strategy — built-in algorithm or AI-authored — gets resolved
into a fully-computed `SimulationTrace` object **before** any animation runs.
Chinmay's code produces that object. Fibanshu's code only ever consumes it.
Neither of you needs to know how the other's internals work — only the shape
of the object passed between you.

## What's in this folder

```
00-PROJECT-OVERVIEW.md          ← you are here
INTEGRATION-GUIDE.md            ← read together, after both tracks are done
chinmay-logic-track/
  PRD.md                        ← Chinmay's scoped requirements + contracts
  TASKS.md                      ← Chinmay's 60-minute task checklist
fibanshu-interface-track/
  PRD.md                        ← Fibanshu's scoped requirements + contracts
  TASKS.md                      ← Fibanshu's 60-minute task checklist
```

Each developer's `PRD.md` contains the **full** set of shared data contracts
(arena JSON, strategy JSON, SimulationTrace JSON) even though only one of you
"owns" producing or consuming each — this is intentional. Since you're working
in separate repos/folders, both of you need the exact same contract in front
of you so what you build snaps together without a conversation mid-build.

## Timeline

| Phase | Who | Time |
|---|---|---|
| **Step 0 — Contract lock** | Both, together, 5 min | Confirm you're both looking at identical schemas (already written out for you below — this is really just a sanity-check chat, not a work session) and agree on repo/branch naming. |
| **Track A** | Chinmay, solo | ~60 min — see `chinmay-logic-track/TASKS.md` |
| **Track B** | Fibanshu, solo | ~60 min — see `fibanshu-interface-track/TASKS.md` (runs in parallel with Track A) |
| **Integration** | Both, together | ~15–20 min — see `INTEGRATION-GUIDE.md` |

Total wall-clock: roughly 80–85 minutes if both tracks run truly in parallel.

## Why the scope is trimmed from the original 90-minute plan

The source PRD's own MVP success criteria only require **BFS vs. DFS** to
demonstrate "different algorithm, different behavior" (Success Criterion 2)
— A* and Dijkstra add polish but aren't required for a working demo. The
source PRD's own risk table (R7) also names the visited-cell shading effect
and the speed slider as the first things to cut under time pressure. To fit
each track into ~60 minutes of focused work, this package applies exactly
those cuts up front, as **optional stretch items**, rather than leaving them
implicit. If either of you finishes early, pull a stretch item from your own
`TASKS.md` — don't context-switch into the other person's track.
