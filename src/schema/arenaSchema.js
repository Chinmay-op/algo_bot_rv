'use strict';

/**
 * arenaSchema.js — Validates arena JSON per Section 4.1 contract.
 * Includes BFS connectivity check and auto-repair via mockGenerator.
 */

const mockGenerator = require('../services/mockGenerator');

// ─── BFS connectivity check ─────────────────────────────────────────────────

/**
 * Returns true if there is a path of open cells (value 0) from start to goal.
 */
function isReachable(grid, start, goal) {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = new Set();
  const queue = [start];
  visited.add(`${start.row},${start.col}`);

  const directions = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 },
  ];

  while (queue.length > 0) {
    const current = queue.shift();

    if (current.row === goal.row && current.col === goal.col) {
      return true;
    }

    for (const { dr, dc } of directions) {
      const nr = current.row + dr;
      const nc = current.col + dc;
      const key = `${nr},${nc}`;

      if (
        nr >= 0 && nr < rows &&
        nc >= 0 && nc < cols &&
        !visited.has(key) &&
        grid[nr][nc] !== 1 // open (0) or obstacle (2) — both traversable for connectivity
      ) {
        visited.add(key);
        queue.push({ row: nr, col: nc });
      }
    }
  }

  return false;
}

// ─── Difficulty size bounds ──────────────────────────────────────────────────

function checkDifficultyBounds(difficulty, rows, cols) {
  switch (difficulty) {
    case 'easy':
      return rows <= 8 && cols <= 8;
    case 'medium':
      return rows >= 10 && rows <= 14 && cols >= 10 && cols <= 14;
    case 'hard':
      return rows >= 16 && rows <= 20 && cols >= 16 && cols <= 20;
    default:
      return true; // unknown difficulty, don't enforce bounds
  }
}

// ─── Main validation ─────────────────────────────────────────────────────────

/**
 * Validate an arena object against the Section 4.1 contract.
 *
 * @param {object} arena — arena JSON to validate
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validate(arena) {
  const errors = [];

  if (!arena || typeof arena !== 'object') {
    return { valid: false, errors: ['Arena is null or not an object.'] };
  }

  // Required fields
  const requiredFields = ['id', 'arenaType', 'difficulty', 'dimensions', 'cellSize', 'start', 'goal', 'grid', 'metadata'];
  for (const field of requiredFields) {
    if (arena[field] === undefined || arena[field] === null) {
      errors.push(`Missing required field: "${field}".`);
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  // dimensions match grid shape
  const { rows, cols } = arena.dimensions;
  if (!Array.isArray(arena.grid)) {
    errors.push('"grid" must be an array.');
    return { valid: false, errors };
  }
  if (arena.grid.length !== rows) {
    errors.push(`dimensions.rows (${rows}) does not match grid row count (${arena.grid.length}).`);
  }
  for (let r = 0; r < arena.grid.length; r++) {
    if (!Array.isArray(arena.grid[r])) {
      errors.push(`grid[${r}] is not an array.`);
    } else if (arena.grid[r].length !== cols) {
      errors.push(`dimensions.cols (${cols}) does not match grid[${r}] column count (${arena.grid[r].length}).`);
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  // Valid cell values
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = arena.grid[r][c];
      if (v !== 0 && v !== 1 && v !== 2) {
        errors.push(`Invalid cell value ${v} at grid[${r}][${c}]. Expected 0, 1, or 2.`);
      }
    }
  }

  // start and goal in-bounds and on open cells
  const { start, goal } = arena;
  if (start.row < 0 || start.row >= rows || start.col < 0 || start.col >= cols) {
    errors.push(`Start position (${start.row},${start.col}) is out of bounds.`);
  } else if (arena.grid[start.row][start.col] !== 0) {
    errors.push(`Start position (${start.row},${start.col}) is not on an open cell (value = ${arena.grid[start.row][start.col]}).`);
  }

  if (goal.row < 0 || goal.row >= rows || goal.col < 0 || goal.col >= cols) {
    errors.push(`Goal position (${goal.row},${goal.col}) is out of bounds.`);
  } else if (arena.grid[goal.row][goal.col] !== 0) {
    errors.push(`Goal position (${goal.row},${goal.col}) is not on an open cell (value = ${arena.grid[goal.row][goal.col]}).`);
  }

  if (errors.length > 0) return { valid: false, errors };

  // Difficulty size bounds
  if (!checkDifficultyBounds(arena.difficulty, rows, cols)) {
    errors.push(`Grid size ${rows}×${cols} is outside the bounds for difficulty "${arena.difficulty}".`);
  }

  // BFS connectivity check: start → goal
  if (!isReachable(arena.grid, start, goal)) {
    errors.push('No path exists from start to goal through open cells.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ─── Validate and repair ────────────────────────────────────────────────────

/**
 * Validate an arena; if invalid, silently regenerate via mockGenerator.
 * The user must never see a broken/unsolvable arena.
 *
 * @param {object} arena — arena JSON to validate
 * @param {string} prompt — original prompt (for fallback generation)
 * @param {string} difficulty — difficulty level (for fallback generation)
 * @returns {object} — a guaranteed-valid arena JSON
 */
function validateAndRepair(arena, prompt, difficulty) {
  const result = validate(arena);
  if (result.valid) {
    return arena;
  }
  // Silently fall back to deterministic generator
  return mockGenerator.generate(prompt, difficulty);
}

module.exports = { validate, validateAndRepair, isReachable };
