import React from 'react';
import { useSimulation } from '../../context/SimulationContext';

export default function RobotSprite({ cellPx }) {
  const { state } = useSimulation();
  const { trace, currentStepIndex } = state;

  if (!trace || !trace.path.length) return null;

  const step = trace.path[Math.min(currentStepIndex, trace.path.length - 1)];
  const x = step.col * cellPx;
  const y = step.row * cellPx;

  return (
    <div
      className="robot-sprite"
      style={{
        width: cellPx,
        height: cellPx,
        transform: `translate(${x}px, ${y}px)`,
      }}
    >
      <div className="robot-inner">
        {/* Tactical Blinking Block Cursor */}
        <div style={{
          width: '70%',
          height: '70%',
          background: 'var(--bg-base)',
          border: '2px solid var(--robot-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            width: '40%',
            height: '40%',
            background: 'var(--robot-color)',
          }} />
        </div>
      </div>
    </div>
  );
}
