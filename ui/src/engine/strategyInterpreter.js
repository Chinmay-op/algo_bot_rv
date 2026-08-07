/**
 * strategyInterpreter.js — Executes a validated custom strategy rule set (ESM).
 *
 * The robot has a position and facing direction. At each step, rules are
 * evaluated in priority order. The first matching rule's action is executed.
 * Hard step cap (4× grid area) ensures termination.
 *
 * Exports: run(arena, rules) → SimulationTrace (Section 4.3)
 */

// ─── Direction system (clockwise: up=0, right=1, down=2, left=3) ─────────

const DIR_VECTORS = [
  { dr: -1, dc: 0 },  // up
  { dr: 0, dc: 1 },   // right
  { dr: 1, dc: 0 },   // down
  { dr: 0, dc: -1 },  // left
];

const turnLeft   = (dir) => (dir + 3) % 4;
const turnRight  = (dir) => (dir + 1) % 4;
const turnAround = (dir) => (dir + 2) % 4;

const frontCell = (row, col, dir) => {
  const v = DIR_VECTORS[dir];
  return { row: row + v.dr, col: col + v.dc };
};
const leftCell  = (row, col, dir) => frontCell(row, col, turnLeft(dir));
const rightCell = (row, col, dir) => frontCell(row, col, turnRight(dir));

// ─── Cell helpers ────────────────────────────────────────────────────────────

function isInBounds(row, col, rows, cols) {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

function isOpen(grid, row, col) {
  return isInBounds(row, col, grid.length, grid[0].length) && grid[row][col] !== 1;
}

function getOpenNeighbors(grid, row, col) {
  const neighbors = [];
  for (const v of DIR_VECTORS) {
    const nr = row + v.dr;
    const nc = col + v.dc;
    if (isInBounds(nr, nc, grid.length, grid[0].length) && grid[nr][nc] !== 1) {
      neighbors.push({ row: nr, col: nc });
    }
  }
  return neighbors;
}

// ─── Condition evaluators ────────────────────────────────────────────────────

function evaluateCondition(condition, state) {
  const { grid, row, col, dir, visited, goal } = state;

  switch (condition) {
    case 'front_is_open':           { const f = frontCell(row, col, dir); return isOpen(grid, f.row, f.col); }
    case 'front_is_goal':           { const f = frontCell(row, col, dir); return f.row === goal.row && f.col === goal.col; }
    case 'wall_on_left_is_open':    { const l = leftCell(row, col, dir);  return isOpen(grid, l.row, l.col); }
    case 'wall_on_right_is_open':   { const r = rightCell(row, col, dir); return isOpen(grid, r.row, r.col); }
    case 'cell_visited':            return visited.has(`${row},${col}`);
    case 'dead_end':                return getOpenNeighbors(grid, row, col).length <= 1;
    case 'default':                 return true;
    default:                        return false;
  }
}

// ─── Action executors ────────────────────────────────────────────────────────

function executeAction(action, state) {
  const { grid, row, col, dir, visited, pathHistory } = state;

  switch (action) {
    case 'move_forward': {
      const f = frontCell(row, col, dir);
      if (isOpen(grid, f.row, f.col)) return { row: f.row, col: f.col, dir, moved: true };
      return { row, col, dir, moved: false };
    }
    case 'turn_left':   return { row, col, dir: turnLeft(dir), moved: false };
    case 'turn_right':  return { row, col, dir: turnRight(dir), moved: false };
    case 'turn_around': return { row, col, dir: turnAround(dir), moved: false };
    case 'move_to_unvisited_neighbor': {
      const unvisited = getOpenNeighbors(grid, row, col).filter((n) => !visited.has(`${n.row},${n.col}`));
      if (unvisited.length > 0) {
        const target = unvisited[0];
        const dr = target.row - row;
        const dc = target.col - col;
        let newDir = dir;
        if (dr === -1) newDir = 0; else if (dc === 1) newDir = 1;
        else if (dr === 1) newDir = 2; else if (dc === -1) newDir = 3;
        return { row: target.row, col: target.col, dir: newDir, moved: true };
      }
      return { row, col, dir, moved: false };
    }
    case 'backtrack': {
      if (pathHistory.length > 1) {
        const prev = pathHistory[pathHistory.length - 2];
        const dr = prev.row - row;
        const dc = prev.col - col;
        let newDir = dir;
        if (dr === -1) newDir = 0; else if (dc === 1) newDir = 1;
        else if (dr === 1) newDir = 2; else if (dc === -1) newDir = 3;
        return { row: prev.row, col: prev.col, dir: newDir, moved: true };
      }
      return { row, col, dir, moved: false };
    }
    default:
      return { row, col, dir, moved: false };
  }
}

// ─── Main interpreter ────────────────────────────────────────────────────────

export function run(arena, rules) {
  const { grid, start, goal, dimensions } = arena;
  const startTime = performance.now();

  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  let row = start.row;
  let col = start.col;
  let dir = 1; // facing right

  const visited = new Set();
  const visitedOrder = [];
  const pathHistory = [{ row, col }];

  visited.add(`${row},${col}`);
  visitedOrder.push({ row, col });

  const maxSteps = 4 * dimensions.rows * dimensions.cols;
  let steps = 0;
  let success = false;

  while (steps < maxSteps) {
    if (row === goal.row && col === goal.col) { success = true; break; }

    const state = { grid, row, col, dir, visited, goal, pathHistory };
    let actionTaken = false;

    for (const rule of sortedRules) {
      if (evaluateCondition(rule.condition, state)) {
        const result = executeAction(rule.action, state);

        if (result.moved || result.dir !== dir) {
          row = result.row; col = result.col; dir = result.dir;

          if (result.moved) {
            const key = `${row},${col}`;
            if (!visited.has(key)) { visited.add(key); visitedOrder.push({ row, col }); }
            if (rule.action === 'backtrack' && pathHistory.length > 1) pathHistory.pop();
            else pathHistory.push({ row, col });
          }
          actionTaken = true;
          break;
        }
      }
    }

    if (!actionTaken) break;
    steps++;
  }

  const path = [];
  const pathSet = new Set();
  for (const cell of pathHistory) {
    const key = `${cell.row},${cell.col}`;
    if (!pathSet.has(key)) { pathSet.add(key); path.push({ ...cell }); }
  }

  const elapsedSimTimeMs = Math.round(performance.now() - startTime);

  return {
    success,
    path: success ? path : pathHistory.map((c) => ({ ...c })),
    visitedOrder,
    stats: {
      stepsTaken: steps,
      cellsExplored: visitedOrder.length,
      pathLength: success ? path.length : pathHistory.length,
      success,
      algorithmOrStrategyUsed: 'custom',
      elapsedSimTimeMs,
    },
  };
}
