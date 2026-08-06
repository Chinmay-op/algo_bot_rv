import React, { createContext, useContext, useReducer } from 'react';
import arenaFixture from '../fixtures/sampleArenaEasy.json';
import traceFixture from '../fixtures/sampleTrace.json';

// ─── Initial State ──────────────────────────────────────────────
const initialState = {
  // Input
  prompt: '',
  difficulty: 'easy',

  // Arena
  arena: arenaFixture,
  arenaStatus: 'ready', // 'idle' | 'loading' | 'ready' | 'error'
  arenaError: null,

  // Strategy
  strategy: null,
  strategyStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'invalid' | 'error'
  strategyError: null,

  // Simulation
  trace: traceFixture,
  simStatus: 'idle', // 'idle' | 'running' | 'paused' | 'complete'
  currentStepIndex: 0,
  speed: 1, // playback multiplier

  // Theme
  currentTheme: 'maze', // 'maze' | 'cyberpunk' | 'warehouse' | 'rescue'
};

// ─── Reducer ────────────────────────────────────────────────────
function simulationReducer(state, action) {
  switch (action.type) {
    case 'SET_PROMPT':
      return { ...state, prompt: action.payload };
    case 'SET_DIFFICULTY':
      return { ...state, difficulty: action.payload };
    case 'SET_ARENA_STATUS':
      return { ...state, arenaStatus: action.payload };
    case 'SET_ARENA':
      return { ...state, arena: action.payload, arenaStatus: 'ready', arenaError: null };
    case 'SET_ARENA_ERROR':
      return { ...state, arenaStatus: 'error', arenaError: action.payload };
    case 'SET_STRATEGY':
      return { ...state, strategy: action.payload, strategyStatus: 'ready', strategyError: null };
    case 'SET_STRATEGY_STATUS':
      return { ...state, strategyStatus: action.payload };
    case 'SET_STRATEGY_ERROR':
      return { ...state, strategyStatus: 'invalid', strategyError: action.payload };
    case 'SET_TRACE':
      return { ...state, trace: action.payload, simStatus: 'idle', currentStepIndex: 0 };
    case 'SET_SIM_STATUS':
      return { ...state, simStatus: action.payload };
    case 'SET_STEP_INDEX':
      return { ...state, currentStepIndex: action.payload };
    case 'SET_SPEED':
      return { ...state, speed: action.payload };
    case 'SET_THEME':
      return { ...state, currentTheme: action.payload };
    case 'RESET_SIM':
      return { ...state, simStatus: 'idle', currentStepIndex: 0 };
    default:
      return state;
  }
}

// ─── Context ────────────────────────────────────────────────────
const SimulationContext = createContext(null);

export function SimulationProvider({ children }) {
  const [state, dispatch] = useReducer(simulationReducer, initialState);
  return (
    <SimulationContext.Provider value={{ state, dispatch }}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) throw new Error('useSimulation must be used within SimulationProvider');
  return ctx;
}
