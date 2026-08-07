import React from 'react';

export default function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="error-banner">
      <div className="error-icon">⚠</div>
      <div>
        <div className="error-title">SYSTEM ALERT</div>
        <div className="error-msg">{message}</div>
      </div>
    </div>
  );
}
