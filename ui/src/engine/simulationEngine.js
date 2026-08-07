/**
 * simulationEngine.js — Single entry point for running simulations (ESM).
 * Dispatches to the correct algorithm or the custom strategy interpreter.
 *
 * Exports: run(arena, strategy) → SimulationTrace (Section 4.3)
 */

import { solve as solveBfs } from './algorithms/bfs.js';
import { solve as solveDfs } from './algorithms/dfs.js';
import { solve as solveAstar } from './algorithms/astar.js';
import { solve as solveDijkstra } from './algorithms/dijkstra.js';
import { run as runInterpreter } from './strategyInterpreter.js';

const ALGORITHMS = {
  bfs: solveBfs,
  dfs: solveDfs,
  astar: solveAstar,
  dijkstra: solveDijkstra,
};

/**
 * Run a simulation on the given arena using the specified strategy.
 * This is the ONLY function the rest of the app ever calls to get a trace.
 */
export function run(arena, strategy) {
  if (!arena || !strategy) {
    throw new Error('simulationEngine.run requires both an arena and a strategy.');
  }

  if (strategy.type === 'built-in') {
    const solver = ALGORITHMS[strategy.algorithm];
    if (!solver) {
      throw new Error(
        `Unknown algorithm "${strategy.algorithm}". Supported: ${Object.keys(ALGORITHMS).join(', ')}.`
      );
    }
    return solver(arena);
  }

  if (strategy.type === 'custom') {
    if (!Array.isArray(strategy.rules) || strategy.rules.length === 0) {
      throw new Error('Custom strategy must include a non-empty "rules" array.');
    }
    return runInterpreter(arena, strategy.rules);
  }

  throw new Error(`Unknown strategy type "${strategy.type}".`);
}
