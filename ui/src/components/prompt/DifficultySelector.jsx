import React from 'react';
import { useSimulation } from '../../context/SimulationContext';

const LEVELS = ['easy', 'medium', 'hard'];

export default function DifficultySelector() {
  const { state, dispatch } = useSimulation();
  const { difficulty } = state;

  return (
    <div className="difficulty-group">
      {LEVELS.map(level => (
        <button
          key={level}
          className={`difficulty-btn ${difficulty === level ? 'active' : ''}`}
          data-level={level}
          onClick={() => dispatch({ type: 'SET_DIFFICULTY', payload: level })}
        >
          {level.charAt(0).toUpperCase() + level.slice(1)}
        </button>
      ))}
    </div>
  );
}
