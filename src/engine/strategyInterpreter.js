'use strict';

/**
 * strategyInterpreter.js — Executes a validated custom strategy rule set.
 *
 * The robot has a position and a facing direction. At each step, rules are
 * evaluated in priority order against local state (walls, visited cells,
 * goal proximity). The first matching rule's action is executed.
 *
 * Hard step cap (4× grid area) ensures termination even for inefficient strategies.
 *
 * Exports: run(arena, rules) → SimulationTrace (Section 4.3 contract)
 */

// ─── Direction system ────────────────────────────────────────────────────────

// Directions in clockwise order: up, right, down, left
const DIR_VECTORS = [
  { dr: -1, dc: 0 },  // 0 = up
  { dr: 0, dc: 1 },   // 1 = right
  { dr: 1, dc: 0 },   // 2 = down
  { dr: 0, dc: -1 },  // 3 = left
];

function turnLeft(dir) {
  return (dir + 3) % 4; // counterclockwise
}

function turnRight(dir) {
  return (dir + 1) % 4; // clockwise
}

function turnAround(dir) {
  return (dir + 2) % 4;
}

function frontCell(row, col, dir) {
  const v = DIR_VECTORS[dir];
  return { row: row + v.dr, col: col + v.dc };
}

function leftCell(row, col, dir) {
  return frontCell(row, col, turnLeft(dir));
}

function rightCell(row, col, dir) {
  return frontCell(row, col, turnRight(dir));
}

// ─── Cell helpers ────────────────────────────────────────────────────────────

function isInBounds(row, col, rows, cols) {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

function isOpen(grid, row, col) {
  const rows = grid.length;
  const cols = grid[0].length;
  return isInBounds(row, col, rows, cols) && grid[row][col] !== 1;
}

function getOpenNeighbors(grid, row, col) {
  const rows = grid.length;
  const cols = grid[0].length;
  const neighbors = [];

  for (const v of DIR_VECTORS) {
    const nr = row + v.dr;
    const nc = col + v.dc;
    if (isInBounds(nr, nc, rows, cols) && grid[nr][nc] !== 1) {
      neighbors.push({ row: nr, col: nc });
    }
  }

  return neighbors;
}

// ─── Condition evaluators ────────────────────────────────────────────────────

function evaluateCondition(condition, state) {
  const { grid, row, col, dir, visited, goal } = state;

  switch (condition) {
    case 'front_is_open': {
      const f = frontCell(row, col, dir);
      return isOpen(grid, f.row, f.col);
    }
    case 'front_is_goal': {
      const f = frontCell(row, col, dir);
      return f.row === goal.row && f.col === goal.col;
    }
    case 'wall_on_left_is_open': {
      const l = leftCell(row, col, dir);
      return isOpen(grid, l.row, l.col);
    }
    case 'wall_on_right_is_open': {
      const r = rightCell(row, col, dir);
      return isOpen(grid, r.row, r.col);
    }
    case 'cell_visited': {
      return visited.has(`${row},${col}`);
    }
    case 'dead_end': {
      const openNeighbors = getOpenNeighbors(grid, row, col);
      return openNeighbors.length <= 1;
    }
    case 'default': {
      return true;
    }
    default:
      return false;
  }
}

// ─── Action executors ────────────────────────────────────────────────────────

/**
 * Execute an action. Returns updated { row, col, dir, moved }.
 * `moved` indicates whether the robot changed position (vs. just turning).
 */
function executeAction(action, state) {
  const { grid, row, col, dir, visited, pathHistory } = state;

  switch (action) {
    case 'move_forward': {
      const f = frontCell(row, col, dir);
      if (isOpen(grid, f.row, f.col)) {
        return { row: f.row, col: f.col, dir, moved: true };
      }
      // Can't move forward — stay in place
      return { row, col, dir, moved: false };
    }
    case 'turn_left': {
      return { row, col, dir: turnLeft(dir), moved: false };
    }
    case 'turn_right': {
      return { row, col, dir: turnRight(dir), moved: false };
    }
    case 'turn_around': {
      return { row, col, dir: turnAround(dir), moved: false };
    }
    case 'move_to_unvisited_neighbor': {
      const neighbors = getOpenNeighbors(grid, row, col);
      const unvisited = neighbors.filter((n) => !visited.has(`${n.row},${n.col}`));
      if (unvisited.length > 0) {
        const target = unvisited[0];
        // Update direction to face the target
        const dr = target.row - row;
        const dc = target.col - col;
        let newDir = dir;
        if (dr === -1) newDir = 0; // up
        else if (dc === 1) newDir = 1; // right
        else if (dr === 1) newDir = 2; // down
        else if (dc === -1) newDir = 3; // left
        return { row: target.row, col: target.col, dir: newDir, moved: true };
      }
      // No unvisited neighbors — stay
      return { row, col, dir, moved: false };
    }
    case 'backtrack': {
      if (pathHistory.length > 1) {
        // Go back to previous position in path
        const prev = pathHistory[pathHistory.length - 2];
        const dr = prev.row - row;
        const dc = prev.col - col;
        let newDir = dir;
        if (dr === -1) newDir = 0;
        else if (dc === 1) newDir = 1;
        else if (dr === 1) newDir = 2;
        else if (dc === -1) newDir = 3;
        return { row: prev.row, col: prev.col, dir: newDir, moved: true };
      }
      return { row, col, dir, moved: false };
    }
    default:
      return { row, col, dir, moved: false };
  }
}

// ─── Main interpreter ────────────────────────────────────────────────────────

/**
 * Run a validated custom strategy rule set on the arena.
 *
 * @param {object} arena — valid arena JSON (Section 4.1)
 * @param {Array} rules — validated rules array from strategy JSON (Section 4.2)
 * @returns {object} — SimulationTrace (Section 4.3)
 */
function run(arena, rules) {
  const { grid, start, goal, dimensions } = arena;
  const startTime = Date.now();

  // Sort rules by priority (lower = evaluated first)
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  // Robot state
  let row = start.row;
  let col = start.col;
  let dir = 1; // Start facing right

  const visited = new Set();
  const visitedOrder = [];
  const pathHistory = [{ row, col }]; // full movement history for backtracking

  visited.add(`${row},${col}`);
  visitedOrder.push({ row, col });

  // Hard step cap: 4× grid area
  const maxSteps = 4 * dimensions.rows * dimensions.cols;
  let steps = 0;
  let success = false;

  while (steps < maxSteps) {
    // Check if we reached the goal
    if (row === goal.row && col === goal.col) {
      success = true;
      break;
    }

    // Build current state for condition evaluation
    const state = {
      grid,
      row,
      col,
      dir,
      visited,
      goal,
      pathHistory,
    };

    // Evaluate rules in priority order, execute first match
    let actionTaken = false;

    for (const rule of sortedRules) {
      if (evaluateCondition(rule.condition, state)) {
        const result = executeAction(rule.action, state);

        if (result.moved || result.dir !== dir) {
          row = result.row;
          col = result.col;
          dir = result.dir;

          if (result.moved) {
            const key = `${row},${col}`;
            if (!visited.has(key)) {
              visited.add(key);
              visitedOrder.push({ row, col });
            }

            if (rule.action === 'backtrack' && pathHistory.length > 1) {
              pathHistory.pop();
            } else {
              pathHistory.push({ row, col });
            }
          }

          actionTaken = true;
          break;
        } else {
          // Action matched but couldn't execute (e.g., move_forward into wall)
          // Continue to next rule
          continue;
        }
      }
    }

    // If no rule matched or all actions failed, the robot is stuck
    if (!actionTaken) {
      break;
    }

    steps++;
  }

  // Build the final path: deduplicate the movement path for clean playback
  const path = [];
  const pathSet = new Set();
  for (const cell of pathHistory) {
    const key = `${cell.row},${cell.col}`;
    if (!pathSet.has(key)) {
      pathSet.add(key);
      path.push({ ...cell });
    }
  }

  const elapsedSimTimeMs = Date.now() - startTime;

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

module.exports = { run };
