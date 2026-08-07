'use strict';

/**
 * strategySchema.js — Validates strategy JSON per Section 4.2 contract.
 * Rejects any condition/action outside the allow-list.
 */

// ─── Allow-lists ─────────────────────────────────────────────────────────────

const ALLOWED_CONDITIONS = new Set([
  'wall_on_left_is_open',
  'wall_on_right_is_open',
  'front_is_open',
  'front_is_goal',
  'cell_visited',
  'dead_end',
  'default',
]);

const ALLOWED_ACTIONS = new Set([
  'move_forward',
  'turn_left',
  'turn_right',
  'turn_around',
  'move_to_unvisited_neighbor',
  'backtrack',
]);

const ALLOWED_TYPES = new Set(['built-in', 'custom']);

const ALLOWED_ALGORITHMS = new Set(['bfs', 'dfs', 'astar', 'dijkstra']);

// ─── Main validation ─────────────────────────────────────────────────────────

/**
 * Validate a strategy object against the Section 4.2 contract.
 *
 * @param {object} strategy — strategy JSON to validate
 * @returns {{ valid: boolean, validationMessage: string|null }}
 */
function validate(strategy) {
  if (!strategy || typeof strategy !== 'object') {
    return { valid: false, validationMessage: 'Strategy is null or not an object.' };
  }

  // Type check
  if (!ALLOWED_TYPES.has(strategy.type)) {
    return {
      valid: false,
      validationMessage: `Invalid strategy type "${strategy.type}". Must be "built-in" or "custom".`,
    };
  }

  // Built-in strategy: just needs a valid algorithm name
  if (strategy.type === 'built-in') {
    if (!ALLOWED_ALGORITHMS.has(strategy.algorithm)) {
      return {
        valid: false,
        validationMessage: `Unknown algorithm "${strategy.algorithm}". Supported: ${[...ALLOWED_ALGORITHMS].join(', ')}.`,
      };
    }
    return { valid: true, validationMessage: null };
  }

  // Custom strategy: validate the rules array
  if (!Array.isArray(strategy.rules) || strategy.rules.length === 0) {
    return {
      valid: false,
      validationMessage: 'Custom strategy must include a non-empty "rules" array.',
    };
  }

  const seenPriorities = new Set();

  for (let i = 0; i < strategy.rules.length; i++) {
    const rule = strategy.rules[i];

    if (!rule || typeof rule !== 'object') {
      return {
        valid: false,
        validationMessage: `Rule at index ${i} is not a valid object.`,
      };
    }

    // Priority
    if (typeof rule.priority !== 'number' || !Number.isInteger(rule.priority) || rule.priority < 1) {
      return {
        valid: false,
        validationMessage: `Rule at index ${i} has an invalid priority "${rule.priority}". Must be a positive integer.`,
      };
    }
    if (seenPriorities.has(rule.priority)) {
      return {
        valid: false,
        validationMessage: `Duplicate priority ${rule.priority} found. Each rule must have a unique priority.`,
      };
    }
    seenPriorities.add(rule.priority);

    // Condition
    if (!ALLOWED_CONDITIONS.has(rule.condition)) {
      return {
        valid: false,
        validationMessage: `Rule ${rule.priority} uses unknown condition "${rule.condition}". Allowed: ${[...ALLOWED_CONDITIONS].join(', ')}.`,
      };
    }

    // Action
    if (!ALLOWED_ACTIONS.has(rule.action)) {
      return {
        valid: false,
        validationMessage: `Rule ${rule.priority} uses unknown action "${rule.action}". Allowed: ${[...ALLOWED_ACTIONS].join(', ')}.`,
      };
    }
  }

  // Check that at least one rule has a "default" condition (fallback rule)
  const hasDefault = strategy.rules.some((r) => r.condition === 'default');
  if (!hasDefault) {
    return {
      valid: false,
      validationMessage:
        'Custom strategy should include at least one rule with condition "default" as a fallback, to prevent the robot from getting stuck.',
    };
  }

  return { valid: true, validationMessage: null };
}

module.exports = { validate, ALLOWED_CONDITIONS, ALLOWED_ACTIONS };
