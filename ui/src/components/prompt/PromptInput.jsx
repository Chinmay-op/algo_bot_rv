import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { generateArena } from '../../services/aiService';

const CHIPS = ['Maze with dead ends', 'Warehouse layout', 'Rescue mission', 'Hard labyrinth'];

export default function PromptInput() {
  const { state, dispatch } = useSimulation();
  const { prompt, difficulty, arenaStatus } = state;
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    dispatch({ type: 'SET_ARENA_STATUS', payload: 'loading' });

    try {
      const arena = await generateArena(prompt, difficulty);
      dispatch({ type: 'SET_ARENA', payload: arena });
      // Clear any previous trace — user must pick a strategy for the new arena
      dispatch({ type: 'SET_TRACE', payload: null });
      dispatch({ type: 'SET_STRATEGY', payload: null });
    } catch (err) {
      dispatch({ type: 'SET_ARENA_ERROR', payload: err.message || 'Failed to generate arena.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="topbar-prompt">
      <input
        className="topbar-input"
        type="text"
        placeholder="Describe an arena… e.g. 'warehouse with narrow aisles'"
        value={prompt}
        onChange={e => dispatch({ type: 'SET_PROMPT', payload: e.target.value })}
        onKeyDown={e => e.key === 'Enter' && handleGenerate()}
      />

      <div className="topbar-chips">
        {CHIPS.map(chip => (
          <button
            key={chip}
            className="chip"
            onClick={() => dispatch({ type: 'SET_PROMPT', payload: chip })}
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="topbar-actions">
        <button
          className="btn btn-primary"
          disabled={!prompt.trim() || loading}
          onClick={handleGenerate}
        >
          {loading ? 'Generating…' : 'Generate'}
        </button>
      </div>
    </div>
  );
}
