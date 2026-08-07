import React from 'react';
import { useSimulation } from '../../context/SimulationContext';

const LEVELS = ['easy', 'medium', 'hard'];

export default function DifficultySelector() {
  const { state, dispatch } = useSimulation();
  const { difficulty } = state;

  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      {LEVELS.map(level => (
        <button
          key={level}
          className={`btn ${difficulty === level ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1, padding: '0 8px', height: '36px', fontSize: '0.8rem' }}
          data-level={level}
          onClick={() => dispatch({ type: 'SET_DIFFICULTY', payload: level })}
        >
          {level.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
