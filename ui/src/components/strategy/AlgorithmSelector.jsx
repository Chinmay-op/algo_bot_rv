import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { algorithmCatalog } from '../../config/algorithmCatalog';
import { run as runSimulation } from '../../engine/simulationEngine';
import CustomStrategyInput from './CustomStrategyInput';

export default function AlgorithmSelector() {
  const { state, dispatch } = useSimulation();
  const { strategy, arena } = state;
  const [tab, setTab] = useState('builtin');

  const setAlgo = (algo) => {
    if (algo.comingSoon) return;
    const newStrategy = { type: 'built-in', algorithm: algo.id };
    dispatch({ type: 'SET_STRATEGY', payload: newStrategy });

    // Immediately compute the trace for the selected algorithm
    if (arena) {
      try {
        const trace = runSimulation(arena, newStrategy);
        dispatch({ type: 'SET_TRACE', payload: trace });
      } catch (err) {
        console.error('Failed to compute trace:', err);
      }
    }
  };

  return (
    <div>
      <div className="tab-group">
        <button
          className={`tab-btn ${tab === 'builtin' ? 'active' : ''}`}
          onClick={() => setTab('builtin')}
        >
          STANDARD
        </button>
        <button
          className={`tab-btn ${tab === 'custom' ? 'active' : ''}`}
          onClick={() => setTab('custom')}
        >
          OVERRIDE
        </button>
      </div>

      {tab === 'builtin' && (
        <div className="algo-list">
          {algorithmCatalog.map(algo => {
            const isSelected = strategy?.algorithm === algo.id;
            return (
              <button
                key={algo.id}
                className={`algo-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setAlgo(algo)}
                disabled={algo.comingSoon}
              >
                <div className="algo-card-header">
                  <span className="algo-tag">{algo.name}</span>
                  <span className="algo-name">{algo.fullName}</span>
                  {algo.comingSoon && <span className="algo-soon-badge">Soon</span>}
                </div>
                <p className="algo-desc">{algo.description}</p>
                <p className="algo-best">{algo.bestFor}</p>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'custom' && <CustomStrategyInput />}
    </div>
  );
}
