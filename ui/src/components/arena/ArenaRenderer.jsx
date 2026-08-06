import React, { memo } from 'react';
import '../../styles/arena.css';
import { useSimulation } from '../../context/SimulationContext';
import RobotSprite from './RobotSprite';

// Maps grid value → CSS class
const cellClass = (val) => {
  if (val === 1) return 'arena-cell cell-wall';
  if (val === 2) return 'arena-cell cell-obstacle';
  return 'arena-cell cell-open';
};

// A single cell is memoized — only re-renders if its own props change
const ArenaCell = memo(function ArenaCell({ val, isStart, isGoal, isVisited, isOnPath }) {
  let cls = cellClass(val);
  if (isVisited) cls += ' cell-visited';
  if (isOnPath) cls += ' cell-on-path';
  if (isStart) cls += ' cell-start';
  if (isGoal) cls += ' cell-goal';
  return <div className={cls} />;
});

export default function ArenaRenderer() {
  const { state } = useSimulation();
  const { arena, trace, currentStepIndex } = state;

  if (!arena) return null;

  const { grid, dimensions, start, goal, cellSize } = arena;
  const rows = dimensions.rows;
  const cols = dimensions.cols;

  // Build lookup sets for visited and path cells (up to currentStepIndex)
  const visitedSet = new Set();
  const pathSet = new Set();

  if (trace) {
    trace.visitedOrder.slice(0, currentStepIndex + 1).forEach(c =>
      visitedSet.add(`${c.row}-${c.col}`)
    );
    trace.path.slice(0, currentStepIndex + 1).forEach(c =>
      pathSet.add(`${c.row}-${c.col}`)
    );
  }

  // Compute cell pixel size from max-width constraint (520px max)
  const maxPx = 520;
  const cellPx = Math.floor(Math.min(maxPx / cols, maxPx / rows));

  return (
    <div className="arena-wrapper">
      <div
        className="arena-grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
          width: `${cellPx * cols}px`,
          height: `${cellPx * rows}px`,
        }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => (
            <ArenaCell
              key={`${r}-${c}`}
              val={val}
              isStart={r === start.row && c === start.col}
              isGoal={r === goal.row && c === goal.col}
              isVisited={visitedSet.has(`${r}-${c}`)}
              isOnPath={pathSet.has(`${r}-${c}`)}
            />
          ))
        )}

        {/* Robot sprite absolutely positioned over the grid */}
        {trace && (
          <RobotSprite cellPx={cellPx} />
        )}
      </div>
    </div>
  );
}
