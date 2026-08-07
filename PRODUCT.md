# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
React (Vite)

## Users
Workshop attendees, developers, and learners interested in AI generation of environments and rule-based behaviors.

## Product Purpose
To demonstrate that a natural language prompt can generate not just text, but a structured interactive environment (the arena) and executable behavior (the strategy). The product visually connects the generated data to an on-screen simulation.

## Positioning
A visual AI playground that transforms natural language into a deterministic 2D simulation, driven entirely by strict JSON contracts separating intelligence generation from visual playback.

## Operating Context
Used in a live workshop or web browser context, either pointing to a real AI provider or using offline deterministic mocks when network is unavailable.

## Capabilities and Constraints
- Generates mazes, warehouses, and rescue arenas dynamically from a prompt.
- Executes built-in pathfinding (BFS, DFS) or custom AI-interpreted natural language rules.
- The frontend must never run the pathfinding or AI calls itself; it strictly plays back a `SimulationTrace` over an `arena` JSON.
- Provides playback controls (Play, Pause, Reset) and speed adjustments.

## Evidence on Hand
- Fixtures `sampleArenaEasy.json` and `sampleTrace.json` exist to validate the UI without live AI.
- Defined schemas for Arena, Strategy, and SimulationTrace.

## Product Principles
1. **Strict Decoupling**: The visual layer only consumes `arena` and `trace` objects; it never infers or calculates state.
2. **Immediate Clarity**: The user should instantly see how their prompt influenced both the arena structure and the robot's strategy.
3. **Graceful Fallbacks**: The experience must never break due to an AI failure; deterministic fallbacks keep the simulation running.
