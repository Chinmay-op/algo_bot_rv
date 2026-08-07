'use strict';

/**
 * dfs.js — Depth-First Search pathfinding.
 * Explores as deep as possible before backtracking.
 * NOT shortest-path guaranteed — produces visibly different traversal from BFS.
 * Exports: solve(arena) → SimulationTrace (Section 4.3 contract)
 */

// ─── Neighbor helpers ────────────────────────────────────────────────────────

const DIRECTIONS = [
  { dr: -1, dc: 0 }, // up
  { dr: 1, dc: 0 },  // down
  { dr: 0, dc: -1 }, // left
  { dr: 0, dc: 1 },  // right
];

function getOpenNeighbors(grid, row, col) {
  const rows = grid.length;
  const cols = grid[0].length;
  const neighbors = [];

  for (const { dr, dc } of DIRECTIONS) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] !== 1) {
      neighbors.push({ row: nr, col: nc });
    }
  }

  return neighbors;
}

// ─── DFS solver ──────────────────────────────────────────────────────────────

/**
 * Solve the arena using DFS (iterative, stack-based). Returns a SimulationTrace.
 *
 * @param {object} arena — valid arena JSON (Section 4.1)
 * @returns {object} — SimulationTrace (Section 4.3)
 */
function solve(arena) {
  const { grid, start, goal } = arena;
  const startTime = Date.now();

  const visited = new Set();
  const visitedOrder = [];
  const parent = new Map(); // key → parent key (for path reconstruction)

  const startKey = `${start.row},${start.col}`;
  const goalKey = `${goal.row},${goal.col}`;

  const stack = [{ row: start.row, col: start.col }];
  parent.set(startKey, null);

  let found = false;

  while (stack.length > 0) {
    const current = stack.pop();
    const currentKey = `${current.row},${current.col}`;

    if (visited.has(currentKey)) continue;

    visited.add(currentKey);
    visitedOrder.push({ row: current.row, col: current.col });

    if (currentKey === goalKey) {
      found = true;
      break;
    }

    // Get neighbors — reversed so the "first" neighbor ends up on top of the stack
    // This makes DFS explore in a different order than BFS
    const neighbors = getOpenNeighbors(grid, current.row, current.col).reverse();

    for (const neighbor of neighbors) {
      const nKey = `${neighbor.row},${neighbor.col}`;

      if (!visited.has(nKey)) {
        // Only set parent if not already set (first discovery path for reconstruction)
        if (!parent.has(nKey)) {
          parent.set(nKey, currentKey);
        }
        stack.push(neighbor);
      }
    }
  }

  // Reconstruct path from parent pointers
  const path = [];
  if (found) {
    let key = goalKey;
    while (key !== null) {
      const [r, c] = key.split(',').map(Number);
      path.unshift({ row: r, col: c });
      key = parent.get(key);
    }
  }

  const elapsedSimTimeMs = Date.now() - startTime;

  return {
    success: found,
    path,
    visitedOrder,
    stats: {
      stepsTaken: path.length > 0 ? path.length - 1 : 0,
      cellsExplored: visitedOrder.length,
      pathLength: path.length,
      success: found,
      algorithmOrStrategyUsed: 'dfs',
      elapsedSimTimeMs,
    },
  };
}

module.exports = { solve };
