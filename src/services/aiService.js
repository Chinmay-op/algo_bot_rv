'use strict';

/**
 * aiService.js — AI-powered arena generation and strategy interpretation.
 *
 * Uses GPT-5 via Azure AI endpoint (OpenAI-compatible API).
 * Falls back to mockGenerator on any failure — never surfaces AI errors to users.
 *
 * Exports: generateArena(prompt, difficulty), interpretStrategy(description, arena)
 */

const fs = require('fs');
const path = require('path');
const mockGenerator = require('./mockGenerator');
const arenaSchema = require('../schema/arenaSchema');
const strategySchema = require('../schema/strategySchema');

// ─── Configuration ───────────────────────────────────────────────────────────

/**
 * Load config from .env file at project root (simple parser, no dotenv dependency).
 */
function loadConfig() {
  const defaults = {
    AI_ENDPOINT: 'https://coder-resource.services.ai.azure.com/openai/v1/',
    AI_MODEL: 'gpt-5-chat',
    AI_API_KEY: '',
  };

  try {
    const envPath = path.resolve(__dirname, '..', '..', '.env');
    const content = fs.readFileSync(envPath, 'utf8');
    const parsed = {};
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex > 0) {
        const key = trimmed.slice(0, eqIndex).trim();
        const value = trimmed.slice(eqIndex + 1).trim();
        parsed[key] = value;
      }
    }
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

const CONFIG = loadConfig();

// ─── Internal AI call helper ─────────────────────────────────────────────────

/**
 * Call the AI provider. One small helper so both functions share it.
 * Swapping providers later means editing this one place.
 *
 * @param {string} systemPrompt — system prompt for the model
 * @param {string} userPrompt — user content
 * @param {number} temperature — sampling temperature (default 0.2 for structured output)
 * @returns {Promise<string>} — raw text response from the model
 */
async function callAI(systemPrompt, userPrompt, temperature = 0.2) {
  if (!CONFIG.AI_API_KEY) {
    throw new Error('AI_API_KEY not configured — falling back to offline mode.');
  }

  // Build the endpoint URL for chat completions
  let url = CONFIG.AI_ENDPOINT;
  if (!url.endsWith('/')) url += '/';
  url += 'chat/completions';

  const body = {
    model: CONFIG.AI_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature,
    max_completion_tokens: 4096,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.AI_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`AI API returned ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  if (!data.choices || !data.choices[0] || !data.choices[0].message) {
    throw new Error('Unexpected AI API response format.');
  }

  return data.choices[0].message.content;
}

// ─── Defensive JSON parsing ─────────────────────────────────────────────────

/**
 * Strip markdown code fences and parse JSON.
 * Models frequently wrap output in ```json ... ``` despite instructions.
 */
function parseAIJson(raw) {
  let cleaned = raw.trim();

  // Strip markdown fences: ```json ... ``` or ``` ... ```
  cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '');
  cleaned = cleaned.replace(/\n?\s*```$/i, '');
  cleaned = cleaned.trim();

  return JSON.parse(cleaned);
}

// ─── Arena JSON schema (compact, for the system prompt) ──────────────────────

const ARENA_SCHEMA_EXAMPLE = JSON.stringify({
  id: 'example-001',
  arenaType: 'maze',
  difficulty: 'easy',
  dimensions: { rows: 6, cols: 6 },
  cellSize: 32,
  start: { row: 0, col: 0 },
  goal: { row: 5, col: 5 },
  grid: [
    [0, 0, 1, 0, 0, 0],
    [1, 0, 1, 0, 1, 0],
    [0, 0, 0, 0, 1, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 0],
  ],
  obstacles: [],
  metadata: {
    generatedFromPrompt: 'Generate an easy maze',
    theme: 'maze',
    seed: 1,
    createdAt: '2026-08-06T10:00:00Z',
    source: 'ai',
  },
}, null, 0);

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Generate an arena from a user prompt and difficulty using the AI provider.
 * On any failure (network, malformed JSON, invalid arena), silently falls back
 * to mockGenerator — no user-facing error for this path.
 *
 * @param {string} prompt — user's natural language description
 * @param {string} difficulty — 'easy' | 'medium' | 'hard'
 * @returns {Promise<object>} — guaranteed-valid arena JSON (Section 4.1)
 */
async function generateArena(prompt, difficulty) {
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
- Interpret the theme from the user's prompt (maze / warehouse / rescue / other) and set arenaType and obstacles accordingly (e.g., warehouse → obstacle type "shelf" in aisles; rescue → obstacle type "hazard").
- Set metadata.generatedFromPrompt to the user's original text verbatim.
- Set metadata.source to "ai".

Here is a complete example of a valid 6×6 easy maze arena:
${ARENA_SCHEMA_EXAMPLE}`;

    const userPrompt = `User prompt: "${prompt}"\nDifficulty: "${difficulty}"`;

    const raw = await callAI(systemPrompt, userPrompt, 0.2);
    const arena = parseAIJson(raw);

    // Validate and repair — if the AI produced garbage, mockGenerator handles it
    return arenaSchema.validateAndRepair(arena, prompt, difficulty);
  } catch (err) {
    // Silent fallback — no user-facing error for this path
    console.warn('[aiService] Arena generation failed, using fallback:', err.message);
    return mockGenerator.generate(prompt, difficulty);
  }
}

/**
 * Interpret a user's natural-language strategy description into structured rules.
 * On failure, returns a { valid: false, validationMessage } object rather than throwing.
 *
 * @param {string} description — user's strategy description in plain English
 * @param {object} arena — current arena JSON (for context, not used in prompt currently)
 * @returns {Promise<object>} — strategy JSON (Section 4.2)
 */
async function interpretStrategy(description, arena) {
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

    // If the AI itself says invalid, trust that
    if (strategy.valid === false) {
      return {
        type: 'custom',
        algorithm: null,
        description,
        rules: strategy.rules || [],
        valid: false,
        validationMessage: strategy.validationMessage || 'The AI could not interpret this strategy.',
      };
    }

    // Validate against our allow-list — AI might have hallucinated conditions/actions
    const validation = strategySchema.validate(strategy);
    if (!validation.valid) {
      return {
        type: 'custom',
        algorithm: null,
        description,
        rules: strategy.rules || [],
        valid: false,
        validationMessage: validation.validationMessage,
      };
    }

    return {
      type: 'custom',
      algorithm: null,
      description,
      rules: strategy.rules,
      valid: true,
      validationMessage: null,
    };
  } catch (err) {
    // On failure, return a valid:false strategy object — don't throw
    console.warn('[aiService] Strategy interpretation failed:', err.message);
    return {
      type: 'custom',
      algorithm: null,
      description,
      rules: [],
      valid: false,
      validationMessage: `Failed to interpret strategy: ${err.message}. Please try rephrasing.`,
    };
  }
}

module.exports = { generateArena, interpretStrategy };
