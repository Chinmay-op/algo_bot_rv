import React, { useEffect, useRef } from 'react';
import { useSimulation } from '../../context/SimulationContext';

const SPEED_MS = { 0.5: 600, 1: 350, 2: 180, 4: 80 };

// Minimal SVG icons — no emoji
const IconPlay  = () => <svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5l8 4.5-8 4.5V3.5z"/></svg>;
const IconPause = () => <svg viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/></svg>;
const IconReset = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 8a5 5 0 1 0 1.5-3.5"/><path d="M3 4.5V8h3.5"/></svg>;

export default function SimulationControls() {
  const { state, dispatch } = useSimulation();
  const { trace, simStatus, currentStepIndex, speed, strategyStatus } = state;
  const intervalRef = useRef(null);

  const totalSteps = trace ? trace.path.length - 1 : 0;
  const isComplete  = currentStepIndex >= totalSteps;
  const strategyInvalid = strategyStatus === 'invalid';
  // BUG FIX: block play when strategy is invalid
  const canPlay  = trace && simStatus !== 'running' && !isComplete && !strategyInvalid;
  const canPause = simStatus === 'running';
  const pct = totalSteps ? (currentStepIndex / totalSteps) * 100 : 0;

  useEffect(() => () => clearInterval(intervalRef.current), []);

  useEffect(() => {
    if (simStatus === 'running') {
      clearInterval(intervalRef.current);
      const delay = SPEED_MS[speed] ?? 350;
      intervalRef.current = setInterval(() => {
        dispatch({ type: 'SET_STEP_INDEX', payload: currentStepIndex + 1 });
      }, delay);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [simStatus, currentStepIndex, speed, dispatch]);

  useEffect(() => {
    if (currentStepIndex >= totalSteps && simStatus === 'running') {
      dispatch({ type: 'SET_SIM_STATUS', payload: 'complete' });
    }
  }, [currentStepIndex, totalSteps, simStatus, dispatch]);

  const play  = () => dispatch({ type: 'SET_SIM_STATUS', payload: 'running' });
  const pause = () => dispatch({ type: 'SET_SIM_STATUS', payload: 'paused' });
  const reset = () => { clearInterval(intervalRef.current); dispatch({ type: 'RESET_SIM' }); };

  return (
    <footer className="playbar">
      {/* Transport */}
      <div className="playbar-controls">
        <button className="play-btn play-btn-primary" onClick={play} disabled={!canPlay} title="Play">
          <IconPlay />
        </button>
        <button className="play-btn play-btn-secondary" onClick={pause} disabled={!canPause} title="Pause">
          <IconPause />
        </button>
        <button className="play-btn play-btn-secondary" onClick={reset} disabled={!trace} title="Reset">
          <IconReset />
        </button>
      </div>

      <div className="playbar-divider" />

      {/* Scrub bar + meta */}
      <div className="playbar-progress">
        <div className="playbar-track">
          <div className="playbar-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="playbar-meta">
          <span className="playbar-step">
            Step {currentStepIndex} / {totalSteps}
          </span>
          {simStatus === 'complete' && (
            <span className="playbar-status">Simulation complete</span>
          )}
          {strategyInvalid && (
            <span className="strategy-warning">
              <div className="error-dot" />
              Invalid strategy — resolve before playback
            </span>
          )}
        </div>
      </div>

      <div className="playbar-divider" />

      {/* Speed */}
      <div className="speed-group">
        <span className="speed-label">Speed</span>
        {[0.5, 1, 2, 4].map(s => (
          <button
            key={s}
            className={`speed-btn ${speed === s ? 'active' : ''}`}
            onClick={() => dispatch({ type: 'SET_SPEED', payload: s })}
          >
            {s}x
          </button>
        ))}
      </div>
    </footer>
  );
}
