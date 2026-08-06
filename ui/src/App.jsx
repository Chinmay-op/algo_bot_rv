import React from 'react';
import { SimulationProvider, useSimulation } from './context/SimulationContext';
import './styles/global.css';

import PromptInput from './components/prompt/PromptInput';
import DifficultySelector from './components/prompt/DifficultySelector';
import AlgorithmSelector from './components/strategy/AlgorithmSelector';
import CustomStrategyInput from './components/strategy/CustomStrategyInput';
import ThemeSelector from './components/controls/ThemeSelector';
import ArenaRenderer from './components/arena/ArenaRenderer';
import SimulationControls from './components/controls/SimulationControls';
import StatsPanel from './components/stats/StatsPanel';
import LoadingIndicator from './components/shared/LoadingIndicator';
import ErrorBanner from './components/shared/ErrorBanner';

function AppInner() {
  const { state } = useSimulation();
  const { currentTheme, arenaStatus, arenaError, strategyStatus } = state;

  return (
    <div className={`app-shell theme-${currentTheme}`}>

      {/* ── TOPBAR ── */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-mark">
            {Array.from({ length: 9 }).map((_, i) => <span key={i} />)}
          </div>
          <span className="brand-name"><em>Nav</em>Sim</span>
        </div>

        <PromptInput />
      </header>

      {/* ── LEFT RAIL ── */}
      <aside className="left-rail">
        <div className="rail-section">
          <div className="rail-label">Difficulty</div>
          <DifficultySelector />
        </div>

        <div className="rail-section" style={{ flex: 1 }}>
          <div className="rail-label">Strategy</div>
          <AlgorithmSelector />
          <CustomStrategyInput />
        </div>
      </aside>

      {/* ── ARENA ── */}
      <main className="arena-zone">
        {arenaStatus === 'loading' && <LoadingIndicator message="Generating arena…" />}
        {arenaStatus === 'error' && <ErrorBanner message={arenaError} />}
        <ArenaRenderer />
      </main>

      {/* ── RIGHT RAIL ── */}
      <aside className="right-rail">
        <div className="rail-section">
          <div className="rail-label">Trace Stats</div>
          <StatsPanel />
        </div>
        <div className="rail-section">
          <div className="rail-label">Theme</div>
          <ThemeSelector />
        </div>
      </aside>

      {/* ── PLAYBAR ── */}
      <SimulationControls />
    </div>
  );
}

export default function App() {
  return (
    <SimulationProvider>
      <AppInner />
    </SimulationProvider>
  );
}
