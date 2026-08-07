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
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={play} disabled={!canPlay}>
          <IconPlay /> {trace ? 'EXECUTE' : 'AWAITING PROTOCOL...'}
        </button>
        <button className="btn btn-secondary" onClick={pause} disabled={!canPause}>
          <IconPause /> HALT
        </button>
        <button className="btn btn-secondary" onClick={reset} disabled={!trace}>
          <IconReset /> RECALIBRATE
        </button>
      </div>

      {/* Scrub bar + meta */}
      <div style={{ flex: 1, margin: '0 24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>PROGRESS: STEP {currentStepIndex} / {totalSteps}</span>
          {simStatus === 'complete' && <span style={{ color: 'var(--accent)' }}>SIMULATION COMPLETE</span>}
          {strategyInvalid && <span style={{ color: 'var(--error)' }}>⚠ INVALID STRATEGY</span>}
        </div>
        <div style={{ height: '8px', background: 'var(--bg-base)', border: '1px solid var(--border-strong)', width: '100%' }}>
          <div style={{ height: '100%', background: 'var(--accent)', width: `${pct}%`, transition: 'width 0.2s' }} />
        </div>
      </div>

      {/* Speed */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: '8px' }}>RATE:</span>
        {[0.5, 1, 2, 4].map(s => (
          <button
            key={s}
            className={`btn ${speed === s ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0 8px', height: '32px', minWidth: '40px' }}
            onClick={() => dispatch({ type: 'SET_SPEED', payload: s })}
          >
            {s}X
          </button>
        ))}
      </div>
    </footer>
  );
}
