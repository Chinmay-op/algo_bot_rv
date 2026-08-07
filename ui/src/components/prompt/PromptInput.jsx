import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { generateArena } from '../../services/aiService';
import { run as runSimulation } from '../../engine/simulationEngine';

export default function PromptInput() {
  const { state, dispatch } = useSimulation();
  const { prompt, difficulty, arenaStatus, strategy } = state;
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    dispatch({ type: 'SET_ARENA_STATUS', payload: 'loading' });

    try {
      const arena = await generateArena(prompt, difficulty);
      dispatch({ type: 'SET_ARENA', payload: arena });
      
      // If a strategy is already selected, re-run it on the new arena
      if (strategy && strategy.type === 'built-in') {
        try {
          const trace = runSimulation(arena, strategy);
          dispatch({ type: 'SET_TRACE', payload: trace });
        } catch (err) {
          console.error(err);
          dispatch({ type: 'SET_TRACE', payload: null });
        }
      } else {
        dispatch({ type: 'SET_TRACE', payload: null });
      }
    } catch (err) {
      dispatch({ type: 'SET_ARENA_ERROR', payload: err.message || 'Failed to generate arena.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="topbar-prompt">
      <span style={{color: 'var(--accent)', fontWeight: 'bold'}}>{'>'}</span>
      <input
        className="topbar-input"
        type="text"
        placeholder="ENTER SECTOR PARAMETERS..."
        value={prompt}
        onChange={e => dispatch({ type: 'SET_PROMPT', payload: e.target.value })}
        onKeyDown={e => e.key === 'Enter' && handleGenerate()}
      />

      <div className="topbar-actions">
        <button
          className="btn btn-primary"
          disabled={!prompt.trim() || loading}
          onClick={handleGenerate}
        >
          {loading ? 'PLOTTING...' : 'INITIALIZE'}
        </button>
      </div>
    </div>
  );
}
