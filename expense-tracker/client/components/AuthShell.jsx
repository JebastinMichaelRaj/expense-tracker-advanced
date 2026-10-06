import React from 'react';
import { useTheme } from '../services/theme';

// Shared layout for Login + Register: a brand panel on the left (hidden on phones) and the form on the right
export default function AuthShell({ title, subtitle, children }) {
  const [theme, toggle] = useTheme();
  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="brand"><span className="brand-mark" aria-hidden="true">L</span> Ledger</div>
        <h2>Know where every rupee, dollar or euro goes.</h2>
        <ul>
          <li>📊 Charts that show your spending habits</li>
          <li>🎯 Monthly budget with smart warnings</li>
          <li>🔒 Your data stays private to your account</li>
        </ul>
      </aside>
      <main className="auth-main">
        <button className="icon-btn auth-theme" onClick={toggle} aria-label="Toggle dark mode">{theme === 'light' ? '🌙' : '☀️'}</button>
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
