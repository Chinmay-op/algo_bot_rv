'use strict';

/**
 * test.js — End-to-end test script for Track A (Logic & Intelligence).
 *
 * Runs the full chain:
 *   mockGenerator → arenaSchema.validate → simulationEngine.run
 *
 * Usage: node src/test.js
 */

const mockGenerator = require('./services/mockGenerator');
const arenaSchema = require('./schema/arenaSchema');
const strategySchema = require('./schema/strategySchema');
const bfs = require('./engine/algorithms/bfs');
const dfs = require('./engine/algorithms/dfs');
const simulationEngine = require('./engine/simulationEngine');
const strategyInterpreter = require('./engine/strategyInterpreter');

// ─── Test harness ────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✅ ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ ${testName}`);
    failed++;
  }
}

function section(title) {
  console.log(`\n═══ ${title} ═══`);
}

// ─── Test 1: Mock Generator ──────────────────────────────────────────────────

section('1. Mock Generator');

for (const difficulty of ['easy', 'medium', 'hard']) {
  const arena = mockGenerator.generate(`test ${difficulty} maze`, difficulty);
  const result = arenaSchema.validate(arena);

  assert(result.valid, `generate("test ${difficulty} maze", "${difficulty}") → valid arena`);

  if (!result.valid) {
    console.error('    Errors:', result.errors);
  }

  // Check grid size bounds
  const { rows, cols } = arena.dimensions;
  if (difficulty === 'easy') {
    assert(rows <= 8 && cols <= 8, `  Easy: ${rows}×${cols} ≤ 8×8`);
  } else if (difficulty === 'medium') {
    assert(rows >= 10 && rows <= 14, `  Medium: rows ${rows} in [10,14]`);
  } else {
    assert(rows >= 16 && rows <= 20, `  Hard: rows ${rows} in [16,20]`);
  }

  assert(arena.metadata.source === 'fallback', `  metadata.source = "fallback"`);
}

// Theme detection
const warehouseArena = mockGenerator.generate('build a warehouse layout', 'easy');
assert(warehouseArena.arenaType === 'warehouse', 'Theme detection: "warehouse" prompt → arenaType "warehouse"');

const rescueArena = mockGenerator.generate('rescue mission in a building', 'easy');
assert(rescueArena.arenaType === 'rescue', 'Theme detection: "rescue" prompt → arenaType "rescue"');

const defaultArena = mockGenerator.generate('navigate the grid', 'easy');
assert(defaultArena.arenaType === 'maze', 'Theme detection: no keyword → arenaType "maze"');

// ─── Test 2: Arena Schema Validation ────────────────────────────────────────

section('2. Arena Schema Validation');

// Valid arena passes
const validArena = mockGenerator.generate('test maze', 'easy');
const validResult = arenaSchema.validate(validArena);
assert(validResult.valid, 'Valid arena passes validation');

// Reject wrong dimensions
const badDims = JSON.parse(JSON.stringify(validArena));
badDims.dimensions.rows = 999;
const badDimsResult = arenaSchema.validate(badDims);
assert(!badDimsResult.valid, 'Rejects arena with mismatched dimensions');

// Reject out-of-bounds start
const badStart = JSON.parse(JSON.stringify(validArena));
badStart.start = { row: 100, col: 100 };
const badStartResult = arenaSchema.validate(badStart);
assert(!badStartResult.valid, 'Rejects arena with out-of-bounds start');

// Reject start on wall
const badStartWall = JSON.parse(JSON.stringify(validArena));
badStartWall.grid[0][0] = 1; // wall
badStartWall.start = { row: 0, col: 0 };
const badStartWallResult = arenaSchema.validate(badStartWall);
assert(!badStartWallResult.valid, 'Rejects arena with start on wall cell');

// Reject unreachable goal
const unreachableArena = {
  id: 'test-unreachable',
  arenaType: 'maze',
  difficulty: 'easy',
  dimensions: { rows: 3, cols: 3 },
  cellSize: 32,
  start: { row: 0, col: 0 },
  goal: { row: 2, col: 2 },
  grid: [
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 0],
  ],
  obstacles: [],
  metadata: { generatedFromPrompt: 'test', theme: 'maze', seed: 0, createdAt: '', source: 'test' },
};
const unreachableResult = arenaSchema.validate(unreachableArena);
assert(!unreachableResult.valid, 'Rejects arena with unreachable goal');

// validateAndRepair returns valid arena on bad input
const repaired = arenaSchema.validateAndRepair(unreachableArena, 'test maze', 'easy');
const repairedResult = arenaSchema.validate(repaired);
assert(repairedResult.valid, 'validateAndRepair falls back to mockGenerator for invalid arena');

// ─── Test 3: Strategy Schema Validation ──────────────────────────────────────

section('3. Strategy Schema Validation');

// Valid built-in strategy
const validBuiltIn = { type: 'built-in', algorithm: 'bfs' };
const validBuiltInResult = strategySchema.validate(validBuiltIn);
assert(validBuiltInResult.valid, 'Valid built-in strategy (bfs) passes');

// Invalid algorithm
const badAlgo = { type: 'built-in', algorithm: 'magic' };
const badAlgoResult = strategySchema.validate(badAlgo);
assert(!badAlgoResult.valid, 'Rejects unknown algorithm "magic"');

// Valid custom strategy
const validCustom = {
  type: 'custom',
  rules: [
    { priority: 1, condition: 'front_is_goal', action: 'move_forward' },
    { priority: 2, condition: 'front_is_open', action: 'move_forward' },
    { priority: 3, condition: 'wall_on_left_is_open', action: 'turn_left' },
    { priority: 4, condition: 'default', action: 'turn_right' },
  ],
};
const validCustomResult = strategySchema.validate(validCustom);
assert(validCustomResult.valid, 'Valid custom strategy with allowed conditions/actions passes');

// Reject disallowed condition
const badCondition = {
  type: 'custom',
  rules: [
    { priority: 1, condition: 'can_fly', action: 'move_forward' },
    { priority: 2, condition: 'default', action: 'turn_right' },
  ],
};
const badConditionResult = strategySchema.validate(badCondition);
assert(!badConditionResult.valid, 'Rejects custom strategy with disallowed condition "can_fly"');
assert(
  badConditionResult.validationMessage.includes('can_fly'),
  '  Validation message mentions the bad condition'
);

// Reject disallowed action
const badAction = {
  type: 'custom',
  rules: [
    { priority: 1, condition: 'front_is_open', action: 'teleport' },
    { priority: 2, condition: 'default', action: 'turn_right' },
  ],
};
const badActionResult = strategySchema.validate(badAction);
assert(!badActionResult.valid, 'Rejects custom strategy with disallowed action "teleport"');

// ─── Test 4: BFS + DFS Algorithms ───────────────────────────────────────────

section('4. BFS + DFS Algorithms');

const fixtureArena = require('./fixtures/sampleArenaEasy.json');

const bfsTrace = bfs.solve(fixtureArena);
assert(bfsTrace.success, 'BFS finds a path on fixture arena');
assert(bfsTrace.path.length > 0, 'BFS path is non-empty');
assert(
  bfsTrace.path[0].row === 0 && bfsTrace.path[0].col === 0,
  'BFS path starts at (0,0)'
);
assert(
  bfsTrace.path[bfsTrace.path.length - 1].row === 5 &&
    bfsTrace.path[bfsTrace.path.length - 1].col === 5,
  'BFS path ends at (5,5)'
);
assert(bfsTrace.stats.algorithmOrStrategyUsed === 'bfs', 'BFS stats.algorithmOrStrategyUsed = "bfs"');
assert(bfsTrace.visitedOrder.length > 0, 'BFS visitedOrder is non-empty');

const dfsTrace = dfs.solve(fixtureArena);
assert(dfsTrace.success, 'DFS finds a path on fixture arena');
assert(dfsTrace.path.length > 0, 'DFS path is non-empty');
assert(
  dfsTrace.path[0].row === 0 && dfsTrace.path[0].col === 0,
  'DFS path starts at (0,0)'
);
assert(
  dfsTrace.path[dfsTrace.path.length - 1].row === 5 &&
    dfsTrace.path[dfsTrace.path.length - 1].col === 5,
  'DFS path ends at (5,5)'
);
assert(dfsTrace.stats.algorithmOrStrategyUsed === 'dfs', 'DFS stats.algorithmOrStrategyUsed = "dfs"');

// BFS should find shortest path (≤ DFS path length)
assert(
  bfsTrace.path.length <= dfsTrace.path.length,
  `BFS path (${bfsTrace.path.length}) ≤ DFS path (${dfsTrace.path.length}) — BFS guarantees shortest`
);

// Visited orders should differ (different exploration pattern)
const bfsVisitedStr = JSON.stringify(bfsTrace.visitedOrder);
const dfsVisitedStr = JSON.stringify(dfsTrace.visitedOrder);
assert(bfsVisitedStr !== dfsVisitedStr, 'BFS and DFS produce visibly different visitedOrder');

console.log(`\n  BFS: path=${bfsTrace.path.length} cells, explored=${bfsTrace.stats.cellsExplored}`);
console.log(`  DFS: path=${dfsTrace.path.length} cells, explored=${dfsTrace.stats.cellsExplored}`);

// ─── Test 5: Simulation Engine Dispatcher ────────────────────────────────────

section('5. Simulation Engine Dispatcher');

const engineBfsTrace = simulationEngine.run(fixtureArena, { type: 'built-in', algorithm: 'bfs' });
assert(engineBfsTrace.success, 'simulationEngine.run dispatches BFS correctly');
assert(
  engineBfsTrace.stats.algorithmOrStrategyUsed === 'bfs',
  'Engine BFS trace reports algorithm = "bfs"'
);

const engineDfsTrace = simulationEngine.run(fixtureArena, { type: 'built-in', algorithm: 'dfs' });
assert(engineDfsTrace.success, 'simulationEngine.run dispatches DFS correctly');
assert(
  engineDfsTrace.stats.algorithmOrStrategyUsed === 'dfs',
  'Engine DFS trace reports algorithm = "dfs"'
);

// Custom strategy via engine
const customStrategy = {
  type: 'custom',
  rules: [
    { priority: 1, condition: 'front_is_goal', action: 'move_forward' },
    { priority: 2, condition: 'front_is_open', action: 'move_forward' },
    { priority: 3, condition: 'wall_on_right_is_open', action: 'turn_right' },
    { priority: 4, condition: 'wall_on_left_is_open', action: 'turn_left' },
    { priority: 5, condition: 'default', action: 'turn_around' },
  ],
};
const engineCustomTrace = simulationEngine.run(fixtureArena, customStrategy);
assert(
  engineCustomTrace.stats.algorithmOrStrategyUsed === 'custom',
  'Engine custom trace reports algorithmOrStrategyUsed = "custom"'
);
console.log(`  Custom strategy: success=${engineCustomTrace.success}, steps=${engineCustomTrace.stats.stepsTaken}`);

// ─── Test 6: Strategy Interpreter ────────────────────────────────────────────

section('6. Strategy Interpreter');

// Wall-following strategy (left hand rule)
const leftHandRules = [
  { priority: 1, condition: 'front_is_goal', action: 'move_forward' },
  { priority: 2, condition: 'wall_on_left_is_open', action: 'turn_left' },
  { priority: 3, condition: 'front_is_open', action: 'move_forward' },
  { priority: 4, condition: 'default', action: 'turn_right' },
];
const leftHandTrace = strategyInterpreter.run(fixtureArena, leftHandRules);
assert(leftHandTrace.visitedOrder.length > 0, 'Strategy interpreter tracks visitedOrder');
assert(leftHandTrace.path.length > 0, 'Strategy interpreter produces a path');
assert(
  leftHandTrace.stats.stepsTaken <= 4 * 6 * 6,
  `Step cap respected: ${leftHandTrace.stats.stepsTaken} ≤ ${4 * 6 * 6}`
);
console.log(`  Left-hand rule: success=${leftHandTrace.success}, steps=${leftHandTrace.stats.stepsTaken}`);

// Strategy that will hit the step cap (deliberately bad — always turn right)
const spinStrategy = [
  { priority: 1, condition: 'default', action: 'turn_right' },
];

// This won't pass strategySchema (needs a default that moves), but interpreter
// doesn't validate — it just runs. It should hit the step cap.
// Actually turn_right doesn't move, so it'll just spin in place until cap.
// The loop in strategyInterpreter considers "turned" as actionTaken, so it WILL loop.
// Let's verify it terminates.
const spinTrace = strategyInterpreter.run(fixtureArena, spinStrategy);
assert(
  spinTrace.stats.stepsTaken >= 4 * 6 * 6 - 1 || !spinTrace.success,
  'Spin strategy hits step cap or marks success=false'
);
console.log(`  Spin strategy: terminated after ${spinTrace.stats.stepsTaken} steps, success=${spinTrace.success}`);

// ─── Test 7: Full Chain ──────────────────────────────────────────────────────

section('7. Full Chain: mockGenerator → validate → run');

for (const diff of ['easy', 'medium', 'hard']) {
  const arena = mockGenerator.generate(`full chain test ${diff}`, diff);
  const validation = arenaSchema.validate(arena);
  assert(validation.valid, `[${diff}] mockGenerator → arenaSchema.validate = valid`);

  const trace = simulationEngine.run(arena, { type: 'built-in', algorithm: 'bfs' });
  assert(trace.success, `[${diff}] → simulationEngine.run(BFS) = success`);
  assert(trace.path.length > 0, `[${diff}] → path.length = ${trace.path.length}`);
}

// ─── Summary ─────────────────────────────────────────────────────────────────

console.log('\n' + '═'.repeat(50));
console.log(`\n  Total: ${passed + failed} tests | ✅ ${passed} passed | ❌ ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('  🎉 All tests passed! Track A is ready for integration.\n');
}
