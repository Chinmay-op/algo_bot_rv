import React from 'react';

export default function LoadingIndicator({ message = 'Loading…' }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.85rem',
    }}>
      <div style={{
        width: 18, height: 18, borderRadius: '50%',
        border: '2px solid var(--border-default)',
        borderTopColor: 'var(--accent)',
        animation: 'spin 0.7s linear infinite',
      }} />
      <span>{message}</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
