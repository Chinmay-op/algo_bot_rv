/**
 * aiService.js — AI-powered arena generation and strategy interpretation (ESM).
 *
 * Browser-compatible: uses import.meta.env for config, fetch API for calls.
 * Falls back to mockGenerator on any failure — never surfaces AI errors to users.
 *
 * Exports: generateArena(prompt, difficulty), interpretStrategy(description, arena)
 */

import { generate } from './mockGenerator.js';
import { validateAndRepair } from '../schema/arenaSchema.js';
import { validate as validateStrategy } from '../schema/strategySchema.js';

// ─── Configuration (from Vite env vars) ──────────────────────────────────────

function getConfig() {
  return {
    endpoint: import.meta.env.VITE_AI_ENDPOINT || '',
    model: import.meta.env.VITE_AI_MODEL || 'gpt-5-chat',
    apiKey: import.meta.env.VITE_AI_API_KEY || '',
  };
}

// ─── Internal AI call helper ─────────────────────────────────────────────────

async function callAI(systemPrompt, userPrompt) {
  const config = getConfig();

  if (!config.apiKey) {
    throw new Error('VITE_AI_API_KEY not configured — falling back to offline mode.');
  }

  let url = config.endpoint;
  if (!url.endsWith('/')) url += '/';
  url += 'chat/completions';

  const body = {
    model: config.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    max_completion_tokens: 4096,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`AI API returned ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  if (!data.choices?.[0]?.message) {
    throw new Error('Unexpected AI API response format.');
  }

  return data.choices[0].message.content;
}

// ─── Defensive JSON parsing ─────────────────────────────────────────────────

function parseAIJson(raw) {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '');
  cleaned = cleaned.replace(/\n?\s*```$/i, '');
  cleaned = cleaned.trim();
  return JSON.parse(cleaned);
}

// ─── Compact example for the system prompt ──────────────────────────────────

const ARENA_SCHEMA_EXAMPLE = JSON.stringify({
  id: 'example-001', arenaType: 'maze', difficulty: 'easy',
  dimensions: { rows: 6, cols: 6 }, cellSize: 32,
  start: { row: 0, col: 0 }, goal: { row: 5, col: 5 },
  grid: [[0,0,1,0,0,0],[1,0,1,0,1,0],[0,0,0,0,1,0],[0,1,1,1,1,0],[0,1,0,0,0,0],[0,0,0,1,1,0]],
  obstacles: [],
  metadata: { generatedFromPrompt: 'Generate an easy maze', theme: 'maze', seed: 1, createdAt: '2026-08-06T10:00:00Z', source: 'ai' },
});

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Generate an arena from a user prompt and difficulty using the AI provider.
 * On any failure, silently falls back to mockGenerator.
 */
export async function generateArena(prompt, difficulty) {
  try {
    const systemPrompt = `You generate a 2D grid arena for a navigation simulation as STRICT JSON matching this schema exactly:
{
  "id": "string (uuid)",
  "arenaType": "maze | warehouse | rescue | line-follow | custom",
  "difficulty": "easy | medium | hard",
  "dimensions": { "rows": number, "cols": number },
  "cellSize": 32,
  "start": { "row": number, "col": number },
  "goal": { "row": number, "col": number },
  "grid": [[0,0,1,...], ...],
  "obstacles": [{ "row": number, "col": number, "type": "string" }],
  "metadata": {
    "generatedFromPrompt": "string",
    "theme": "string",
    "seed": number,
    "createdAt": "ISO date string",
    "source": "ai"
  }
}

Rules:
- Output ONLY valid JSON. No markdown fences, no commentary, no explanation.
- "grid" must be a 2D array of 0 (open), 1 (wall), or 2 (obstacle).
- dimensions.rows/cols MUST match the grid array's actual shape.
- start and goal MUST be on open (0) cells, and MUST be reachable from one another through open cells only.
- Difficulty "${difficulty}" determines size and complexity:
  - easy: 6-8 per side, few dead ends, mostly direct paths.
  - medium: 10-14 per side, several branching dead ends.
  - hard: 16-20 per side, many dead ends, longer forced detours.
- Interpret the theme from the user's prompt (maze / warehouse / rescue / other) and set arenaType and obstacles accordingly.
- Set metadata.generatedFromPrompt to the user's original text verbatim.
- Set metadata.source to "ai".

Here is a complete example of a valid 6×6 easy maze arena:
${ARENA_SCHEMA_EXAMPLE}`;

    const userPrompt = `User prompt: "${prompt}"\nDifficulty: "${difficulty}"`;

    const raw = await callAI(systemPrompt, userPrompt, 0.2);
    const arena = parseAIJson(raw);

    return validateAndRepair(arena, prompt, difficulty);
  } catch (err) {
    console.warn('[aiService] Arena generation failed, using fallback:', err.message);
    return generate(prompt, difficulty);
  }
}

/**
 * Interpret a user's natural-language strategy description into structured rules.
 * On failure, returns a { valid: false, validationMessage } object.
 */
export async function interpretStrategy(description, arena) {
  try {
    const systemPrompt = `You convert a user's natural-language robot-navigation strategy into a structured rule list as STRICT JSON matching this schema:
{
  "type": "custom",
  "algorithm": null,
  "description": "string (the user's original text)",
  "rules": [
    { "priority": 1, "condition": "condition_name", "action": "action_name" }
  ],
  "valid": true,
  "validationMessage": null
}

Rules:
- Output ONLY valid JSON, no commentary.
- Each rule has: priority (lower = evaluated first), condition, action.
- Allowed conditions: wall_on_left_is_open, wall_on_right_is_open, front_is_open, front_is_goal, cell_visited, dead_end, default.
- Allowed actions: move_forward, turn_left, turn_right, turn_around, move_to_unvisited_neighbor, backtrack.
- If the user's instructions are ambiguous, incomplete, or self-contradictory, set "valid": false and write a short, specific, plain-language "validationMessage" explaining exactly what's unclear and what you need. Do NOT guess or silently resolve conflicts.
- If valid, set "valid": true and "validationMessage": null.
- Always include a rule with condition "default" as the lowest priority fallback.
- Set "description" to the user's original text verbatim.
- Set "type" to "custom".`;

    const userPrompt = `User's strategy description: "${description}"`;

    const raw = await callAI(systemPrompt, userPrompt, 0.2);
    const strategy = parseAIJson(raw);

    // If AI itself flagged invalid, trust it
    if (strategy.valid === false) {
      return {
        type: 'custom', algorithm: null, description,
        rules: strategy.rules || [],
        valid: false,
        validationMessage: strategy.validationMessage || 'The AI could not interpret this strategy.',
      };
    }

    // Validate against our allow-list
    const validation = validateStrategy(strategy);
    if (!validation.valid) {
      return {
        type: 'custom', algorithm: null, description,
        rules: strategy.rules || [],
        valid: false,
        validationMessage: validation.validationMessage,
      };
    }

    return {
      type: 'custom', algorithm: null, description,
      rules: strategy.rules,
      valid: true,
      validationMessage: null,
    };
  } catch (err) {
    console.warn('[aiService] Strategy interpretation failed:', err.message);
    return {
      type: 'custom', algorithm: null, description,
      rules: [],
      valid: false,
      validationMessage: `Failed to interpret strategy: ${err.message}. Please try rephrasing.`,
    };
  }
}
