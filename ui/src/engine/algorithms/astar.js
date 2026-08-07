/**
 * astar.js — A* pathfinding.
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

function manhattan(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
}

export function solve(arena) {
  const { grid, start, goal } = arena;
  const startTime = performance.now();

  const visitedOrder = [];
  const parent = new Map();
  const gScore = new Map();
  const fScore = new Map();
  
  const startKey = `${start.row},${start.col}`;
  const goalKey = `${goal.row},${goal.col}`;

  gScore.set(startKey, 0);
  fScore.set(startKey, manhattan(start.row, start.col, goal.row, goal.col));

  // simple array-based priority queue for small grids
  const openSet = [{ row: start.row, col: start.col, f: fScore.get(startKey) }];
  const inOpenSet = new Set([startKey]);
  const closedSet = new Set();

  let found = false;

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.f - b.f);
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
      
      const tentativeGScore = gScore.get(currentKey) + neighbor.cost;
      const currentGScore = gScore.has(nKey) ? gScore.get(nKey) : Infinity;

      if (tentativeGScore < currentGScore) {
        parent.set(nKey, currentKey);
        gScore.set(nKey, tentativeGScore);
        const f = tentativeGScore + manhattan(neighbor.row, neighbor.col, goal.row, goal.col);
        fScore.set(nKey, f);
        
        if (!inOpenSet.has(nKey)) {
          openSet.push({ row: neighbor.row, col: neighbor.col, f });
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
      algorithmOrStrategyUsed: 'astar',
      elapsedSimTimeMs,
    },
  };
}
