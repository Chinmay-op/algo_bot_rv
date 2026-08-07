import React from 'react';
import { useSimulation } from '../../context/SimulationContext';

export default function StatsPanel() {
  const { state } = useSimulation();
  const { trace, strategy } = state;

  if (!trace) return null;
  const { stats } = trace;

  const rows = [
    { label: 'Algorithm',       value: stats.algorithmOrStrategyUsed?.toUpperCase() ?? strategy?.algorithm?.toUpperCase() ?? '—' },
    { label: 'Path Length',     value: stats.pathLength },
    { label: 'Steps Taken',     value: stats.stepsTaken },
    { label: 'Cells Explored',  value: stats.cellsExplored },
    { label: 'Sim Time',        value: `${(stats.elapsedSimTimeMs / 1000).toFixed(1)}s` },
    { label: 'Success',         value: stats.success ? 'Yes' : 'No', isStatus: true },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
      {rows.map(r => (
        <div key={r.label} className="stat-item">
          <div className="stat-label">{r.label}</div>
          <div className={`stat-value ${r.isStatus ? (stats.success ? 'success' : 'failure') : ''}`}>
            {r.value}
          </div>
        </div>
      ))}
    </div>
  );
}
