'use strict';

/**
 * simulationEngine.js — Single entry point for running simulations.
 * Dispatches to the correct algorithm or the custom strategy interpreter.
 *
 * Exports: run(arena, strategy) → SimulationTrace (Section 4.3)
 */

const bfs = require('./algorithms/bfs');
const dfs = require('./algorithms/dfs');
const strategyInterpreter = require('./strategyInterpreter');

// ─── Algorithm registry ──────────────────────────────────────────────────────

const ALGORITHMS = {
  bfs: bfs.solve,
  dfs: dfs.solve,
  // Stretch goals — uncomment when implemented:
  // astar: require('./algorithms/astar').solve,
  // dijkstra: require('./algorithms/dijkstra').solve,
};

// ─── Main dispatcher ────────────────────────────────────────────────────────

/**
 * Run a simulation on the given arena using the specified strategy.
 *
 * This is the ONLY function the rest of the app ever calls to get a trace.
 *
 * @param {object} arena — validated arena JSON (Section 4.1)
 * @param {object} strategy — strategy JSON (Section 4.2)
 * @returns {object} — SimulationTrace (Section 4.3)
 * @throws {Error} if strategy type or algorithm is unknown
 */
function run(arena, strategy) {
  if (!arena || !strategy) {
    throw new Error('simulationEngine.run requires both an arena and a strategy.');
  }

  if (strategy.type === 'built-in') {
    const algorithmName = strategy.algorithm;
    const solver = ALGORITHMS[algorithmName];

    if (!solver) {
      throw new Error(
        `Unknown built-in algorithm "${algorithmName}". Supported: ${Object.keys(ALGORITHMS).join(', ')}.`
      );
    }

    return solver(arena);
  }

  if (strategy.type === 'custom') {
    if (!Array.isArray(strategy.rules) || strategy.rules.length === 0) {
      throw new Error('Custom strategy must include a non-empty "rules" array.');
    }

    return strategyInterpreter.run(arena, strategy.rules);
  }

  throw new Error(`Unknown strategy type "${strategy.type}". Expected "built-in" or "custom".`);
}

module.exports = { run };
