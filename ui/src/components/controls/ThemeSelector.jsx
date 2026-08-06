import React from 'react';
import { useSimulation } from '../../context/SimulationContext';

const THEMES = [
  { id: 'maze',      label: 'Maze',      desc: 'Dark dungeon' },
  { id: 'cyberpunk', label: 'Cyberpunk', desc: 'Neon grid' },
  { id: 'warehouse', label: 'Warehouse', desc: 'Industrial' },
  { id: 'rescue',    label: 'Rescue',   desc: 'Ops green' },
];

export default function ThemeSelector() {
  const { state, dispatch } = useSimulation();
  const { currentTheme } = state;

  return (
    <div className="theme-list">
      {THEMES.map(t => (
        <button
          key={t.id}
          className={`theme-btn ${currentTheme === t.id ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'SET_THEME', payload: t.id })}
        >
          <span className="theme-btn-name">{t.label}</span>
          <span className="theme-btn-desc">{t.desc}</span>
        </button>
      ))}
    </div>
  );
}
