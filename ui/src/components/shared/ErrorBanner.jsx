import React from 'react';

export default function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div style={{
      background: 'var(--error-dim)',
      border: '1px solid var(--error)',
      borderRadius: 8,
      padding: '10px 14px',
      color: 'var(--error)',
      fontSize: '0.82rem',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 10,
    }}>
      {/* Minimal geometric error indicator — no emoji */}
      <span style={{
        display: 'inline-block',
        width: 14, height: 14,
        borderRadius: 2,
        background: 'var(--error)',
        flexShrink: 0,
        marginTop: 2,
      }} />
      <span>{message}</span>
    </div>
  );
}
