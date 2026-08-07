'use strict';

/**
 * mockGenerator.js — Deterministic, keyword-based arena generator.
 * Zero network calls. Produces schema-valid arena JSON.
 * Used as the offline fallback when AI calls fail.
 */

const crypto = require('crypto');

// ─── Seeded PRNG (Mulberry32) ────────────────────────────────────────────────

function hashSeed(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function mulberry32(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Theme detection ─────────────────────────────────────────────────────────

function detectTheme(prompt) {
  const lower = (prompt || '').toLowerCase();
  if (lower.includes('warehouse')) return { theme: 'warehouse', arenaType: 'warehouse' };
  if (lower.includes('rescue')) return { theme: 'rescue', arenaType: 'rescue' };
  return { theme: 'maze', arenaType: 'maze' };
}

// ─── Grid size from difficulty ───────────────────────────────────────────────

function gridSizeForDifficulty(difficulty, rng) {
  switch (difficulty) {
    case 'easy':   return 6 + Math.floor(rng() * 3);   // 6–8
    case 'hard':   return 16 + Math.floor(rng() * 5);  // 16–20
    case 'medium':
    default:       return 10 + Math.floor(rng() * 5);  // 10–14
  }
}

// ─── UUID helper ─────────────────────────────────────────────────────────────

function generateId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ─── Guaranteed path carving ─────────────────────────────────────────────────

/**
 * Carve a guaranteed path from start to goal using a biased random walk.
 * The walk moves toward the goal with some randomness for variety.
 */
function carveGuaranteedPath(rows, cols, start, goal, rng) {
  const path = [{ row: start.row, col: start.col }];
  let row = start.row;
  let col = start.col;

  while (row !== goal.row || col !== goal.col) {
    const moves = [];

    if (row < goal.row) moves.push({ row: row + 1, col });
    if (row > goal.row) moves.push({ row: row - 1, col });
    if (col < goal.col) moves.push({ row, col: col + 1 });
    if (col > goal.col) moves.push({ row, col: col - 1 });

    // Pick a random move that trends toward the goal
    const next = moves[Math.floor(rng() * moves.length)];
    row = next.row;
    col = next.col;
    path.push({ row, col });
  }

  return path;
}

// ─── Main generator ──────────────────────────────────────────────────────────

/**
 * Generate a deterministic, schema-valid arena JSON.
 *
 * @param {string} prompt — user's description of the arena
 * @param {string} difficulty — 'easy' | 'medium' | 'hard'
 * @returns {object} — arena JSON per Section 4.1 contract
 */
function generate(prompt, difficulty) {
  const seed = hashSeed((prompt || 'default') + (difficulty || 'medium'));
  const rng = mulberry32(seed);

  const { theme, arenaType } = detectTheme(prompt);
  const size = gridSizeForDifficulty(difficulty || 'medium', rng);
  const rows = size;
  const cols = size;

  const start = { row: 0, col: 0 };
  const goal = { row: rows - 1, col: cols - 1 };

  // 1. Start with all walls
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));

  // 2. Carve guaranteed path — mark all cells on the path as open
  const guaranteedPath = carveGuaranteedPath(rows, cols, start, goal, rng);
  const protectedCells = new Set();
  for (const cell of guaranteedPath) {
    grid[cell.row][cell.col] = 0;
    protectedCells.add(`${cell.row},${cell.col}`);
  }

  // 3. Carve additional open cells for branching / dead ends
  //    More open cells for easier difficulties, fewer for harder
  const openRatio = difficulty === 'easy' ? 0.55 : difficulty === 'hard' ? 0.30 : 0.40;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!protectedCells.has(`${r},${c}`) && rng() < openRatio) {
        grid[r][c] = 0;
      }
    }
  }

  // 4. Place theme-specific obstacles (type 2 cells) on some open non-path cells
  const obstacles = [];
  if (arenaType !== 'maze') {
    const obstacleType = arenaType === 'warehouse' ? 'shelf' : 'hazard';
    const obstacleChance = 0.05;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (
          !protectedCells.has(`${r},${c}`) &&
          grid[r][c] === 0 &&
          rng() < obstacleChance
        ) {
          grid[r][c] = 2;
          obstacles.push({ row: r, col: c, type: obstacleType });
        }
      }
    }
  }

  // Ensure start and goal are open (should already be, but defensive)
  grid[start.row][start.col] = 0;
  grid[goal.row][goal.col] = 0;

  return {
    id: generateId(),
    arenaType,
    difficulty: difficulty || 'medium',
    dimensions: { rows, cols },
    cellSize: 32,
    start,
    goal,
    grid,
    obstacles,
    metadata: {
      generatedFromPrompt: prompt || '',
      theme,
      seed,
      createdAt: new Date().toISOString(),
      source: 'fallback',
    },
  };
}

module.exports = { generate };
