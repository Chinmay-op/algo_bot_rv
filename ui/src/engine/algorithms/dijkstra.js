/**
 * dijkstra.js — Dijkstra's algorithm pathfinding.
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
      // Cost is 2 for obstacles, 1 for open cells (example weighting)
      const cost = grid[nr][nc] === 2 ? 5 : 1; 
      neighbors.push({ row: nr, col: nc, cost });
    }
  }
  return neighbors;
}

export function solve(arena) {
  const { grid, start, goal } = arena;
  const startTime = performance.now();

  const visitedOrder = [];
  const parent = new Map();
  const dist = new Map();
  
  const startKey = `${start.row},${start.col}`;
  const goalKey = `${goal.row},${goal.col}`;

  dist.set(startKey, 0);

  // simple array-based priority queue
  const openSet = [{ row: start.row, col: start.col, d: 0 }];
  const inOpenSet = new Set([startKey]);
  const closedSet = new Set();

  let found = false;

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.d - b.d);
    const current = openSet.shift();
    const currentKey = `${current.row},${current.col}`;
    inOpenSet.delete(currentKey);

    if (!closedSet.has(currentKey)) {
      visitedOrder.push({ row: current.row, col: current.col });
      closedSet.add(currentKey);
    }

    if (currentKey === goalKey) {
      found = true;
      break;
    }

    for (const neighbor of getOpenNeighbors(grid, current.row, current.col)) {
      const nKey = `${neighbor.row},${neighbor.col}`;
      
      const tentativeDist = dist.get(currentKey) + neighbor.cost;
      const currentDist = dist.has(nKey) ? dist.get(nKey) : Infinity;

      if (tentativeDist < currentDist) {
        parent.set(nKey, currentKey);
        dist.set(nKey, tentativeDist);
        
        if (!inOpenSet.has(nKey)) {
          openSet.push({ row: neighbor.row, col: neighbor.col, d: tentativeDist });
          inOpenSet.add(nKey);
        }
      }
    }
  }

  const path = [];
  if (found) {
    let key = goalKey;
    while (key) {
      const [r, c] = key.split(',').map(Number);
      path.unshift({ row: r, col: c });
      key = parent.get(key) || null;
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
      algorithmOrStrategyUsed: 'dijkstra',
      elapsedSimTimeMs,
    },
  };
}
