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
  const { arenaStatus, arenaError, strategyStatus } = state;

  return (
    <div className={`app-shell`}>

      {/* ── TOPBAR ── */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-mark"></div>
          <span className="brand-name">NAVSIM_SYS</span>
        </div>

        <PromptInput />
      </header>

      {/* ── LEFT RAIL (Command Terminal) ── */}
      <aside className="left-rail">
        <div className="rail-section">
          <div className="rail-label">PARAMETER: DIFFICULTY</div>
          <DifficultySelector />
        </div>

        <div className="rail-section">
          <div className="rail-label">PARAMETER: STRATEGY</div>
          <AlgorithmSelector />
        </div>

        <div className="rail-section" style={{ flex: 1 }}>
          <div className="rail-label">TELEMETRY</div>
          <StatsPanel />
        </div>
      </aside>

      {/* ── ARENA (Tactical Display) ── */}
      <main className="arena-zone">
        {arenaStatus === 'loading' && <LoadingIndicator message="PLOTTING SECTOR…" />}
        {arenaStatus === 'error' && <ErrorBanner message={arenaError} />}
        <ArenaRenderer />
      </main>

      {/* ── PLAYBAR (Control Deck) ── */}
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
