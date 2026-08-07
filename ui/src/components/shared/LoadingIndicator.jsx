import React from 'react';

export default function LoadingIndicator({ message = 'Loading…' }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 16px', color: 'var(--text-primary)', fontSize: '1rem',
      fontFamily: 'Space Mono, monospace', fontWeight: 700
    }}>
      <div style={{
        width: 12, height: 18, background: 'var(--accent)',
        animation: 'blink 1s step-end infinite',
      }} />
      <span>{message.toUpperCase()}</span>
      <style>{`@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }`}</style>
    </div>
  );
}
