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
        {/* Clean geometric robot indicator — no emoji */}
        <svg
          viewBox="0 0 20 20"
          width="55%"
          height="55%"
          fill="currentColor"
          style={{ color: '#fff', display: 'block' }}
        >
          {/* Body */}
          <rect x="5" y="7" width="10" height="9" rx="2" />
          {/* Head */}
          <rect x="7" y="2" width="6" height="5" rx="1.5" />
          {/* Eyes */}
          <rect x="8" y="3.5" width="1.5" height="1.5" rx="0.5" fill="var(--bg-base)" />
          <rect x="10.5" y="3.5" width="1.5" height="1.5" rx="0.5" fill="var(--bg-base)" />
          {/* Legs */}
          <rect x="6.5" y="16" width="2.5" height="2.5" rx="1" />
          <rect x="11" y="16" width="2.5" height="2.5" rx="1" />
          {/* Arms */}
          <rect x="2" y="8" width="3" height="2" rx="1" />
          <rect x="15" y="8" width="3" height="2" rx="1" />
        </svg>
      </div>
    </div>
  );
}
