import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { interpretStrategy } from '../../services/aiService';
import { run as runSimulation } from '../../engine/simulationEngine';

export default function CustomStrategyInput() {
  const { state, dispatch } = useSimulation();
  const { strategyStatus, strategyError, arena } = state;
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInterpret = async () => {
    if (!text.trim()) return;
    setLoading(true);
    dispatch({ type: 'SET_STRATEGY_STATUS', payload: 'loading' });

    try {
      const result = await interpretStrategy(text, arena);

      if (result.valid) {
        dispatch({ type: 'SET_STRATEGY', payload: result });
        // Immediately compute the trace for the custom strategy
        if (arena) {
          try {
            const trace = runSimulation(arena, result);
            dispatch({ type: 'SET_TRACE', payload: trace });
          } catch (err) {
            console.error('Failed to compute trace:', err);
          }
        }
      } else {
        dispatch({ type: 'SET_STRATEGY_ERROR', payload: result.validationMessage });
      }
    } catch (err) {
      dispatch({ type: 'SET_STRATEGY_ERROR', payload: err.message || 'Failed to interpret strategy.' });
    } finally {
      setLoading(false);
    }
  };

  const isBlocked = strategyStatus === 'invalid';

  return (
    <div style={{ marginTop: 10 }}>
      <textarea
        className="input"
        rows={4}
        placeholder={'Describe your strategy in plain English…\ne.g. "Keep your left hand on the wall"'}
        value={text}
        onChange={e => {
          setText(e.target.value);
          if (strategyStatus === 'invalid') dispatch({ type: 'SET_STRATEGY_STATUS', payload: 'idle' });
        }}
        style={{ marginBottom: 8 }}
      />

      {isBlocked && strategyError && (
        <div className="error-strip" style={{ marginBottom: 8 }}>
          <div className="error-dot" />
          <span>{strategyError}</span>
        </div>
      )}

      <button
        className="btn btn-primary"
        style={{ width: '100%' }}
        disabled={!text.trim() || loading || !arena}
        onClick={handleInterpret}
      >
        {loading ? 'Interpreting…' : 'Interpret Strategy'}
      </button>
    </div>
  );
}
