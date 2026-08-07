/**
 * bfs.js — Breadth-First Search pathfinding (ESM).
 * Explores layer by layer, guarantees shortest path.
 * Exports: solve(arena) → SimulationTrace (Section 4.3)
 */

const DIRECTIONS = [
  { dr: -1, dc: 0 },
  { dr: 1, dc: 0 },
  { dr: 0, dc: -1 },
  { dr: 0, dc: 1 },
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

export function solve(arena) {
  const { grid, start, goal } = arena;
  const startTime = performance.now();

  const visited = new Set();
  const visitedOrder = [];
  const parent = new Map();

  const startKey = `${start.row},${start.col}`;
  const goalKey = `${goal.row},${goal.col}`;

  const queue = [{ row: start.row, col: start.col }];
  visited.add(startKey);
  visitedOrder.push({ row: start.row, col: start.col });
  parent.set(startKey, null);

  let found = false;

  while (queue.length > 0) {
    const current = queue.shift();
    const currentKey = `${current.row},${current.col}`;

    if (currentKey === goalKey) {
      found = true;
      break;
    }

    for (const neighbor of getOpenNeighbors(grid, current.row, current.col)) {
      const nKey = `${neighbor.row},${neighbor.col}`;
      if (!visited.has(nKey)) {
        visited.add(nKey);
        visitedOrder.push({ row: neighbor.row, col: neighbor.col });
        parent.set(nKey, currentKey);
        queue.push(neighbor);
      }
    }
  }

  const path = [];
  if (found) {
    let key = goalKey;
    while (key !== null) {
      const [r, c] = key.split(',').map(Number);
      path.unshift({ row: r, col: c });
      key = parent.get(key);
    }
  }

  const elapsedSimTimeMs = Math.round(performance.now() - startTime);

  return {
    success: found,
    path,
    visitedOrder,
    stats: {
      stepsTaken: path.length > 0 ? path.length - 1 : 0,
      cellsExplored: visitedOrder.length,
      pathLength: path.length,
      success: found,
      algorithmOrStrategyUsed: 'bfs',
      elapsedSimTimeMs,
    },
  };
}
