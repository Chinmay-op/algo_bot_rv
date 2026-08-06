import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';

const FAKE_VALID = {
  type: 'custom', algorithm: null, description: '',
  rules: [
    { priority: 1, condition: 'wall_on_left_is_open', action: 'turn_left' },
    { priority: 2, condition: 'front_is_open', action: 'move_forward' },
    { priority: 3, condition: 'default', action: 'turn_right' },
  ],
  valid: true, validationMessage: null,
};

const FAKE_INVALID = {
  type: 'custom', algorithm: null, description: '', rules: [],
  valid: false,
  validationMessage: 'Rule 1 and Rule 2 conflict: both trigger when the front is open with left open. Clarify priority.',
};

export default function CustomStrategyInput() {
  const { state, dispatch } = useSimulation();
  const { strategyStatus, strategyError } = state;
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInterpret = () => {
    if (!text.trim()) return;
    setLoading(true);
    dispatch({ type: 'SET_STRATEGY_STATUS', payload: 'loading' });
    setTimeout(() => {
      const isInvalid = text.toLowerCase().split('left').length - 1 >= 2;
      const result = isInvalid ? FAKE_INVALID : FAKE_VALID;
      if (result.valid) {
        dispatch({ type: 'SET_STRATEGY', payload: result });
      } else {
        dispatch({ type: 'SET_STRATEGY_ERROR', payload: result.validationMessage });
      }
      setLoading(false);
    }, 1000);
  };

  const isBlocked = strategyStatus === 'invalid';

  return (
    <div style={{ marginTop: 10 }}>
      <textarea
        className="input"
        rows={4}
        placeholder={'Describe your strategy in plain English…\ne.g. "Keep your left hand on the wall"'}
        value={text}
        onChange={e => {
          setText(e.target.value);
          if (strategyStatus === 'invalid') dispatch({ type: 'SET_STRATEGY_STATUS', payload: 'idle' });
        }}
        style={{ marginBottom: 8 }}
      />

      {isBlocked && strategyError && (
        <div className="error-strip" style={{ marginBottom: 8 }}>
          <div className="error-dot" />
          <span>{strategyError}</span>
        </div>
      )}

      <button
        className="btn btn-primary"
        style={{ width: '100%' }}
        disabled={!text.trim() || loading}
        onClick={handleInterpret}
      >
        {loading ? 'Interpreting…' : 'Interpret Strategy'}
      </button>

      <p style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: 7, lineHeight: 1.5 }}>
        Mention "left" twice to trigger the invalid-strategy state.
      </p>
    </div>
  );
}
