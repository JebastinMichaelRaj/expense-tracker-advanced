import React from 'react';
import { useTheme } from '../services/theme';

export default function TopBar({ name, onSettings, onLogout }) {
  const [theme, toggleTheme] = useTheme();
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">L</span> Ledger
      </div>
      <div className="actions">
        <span className="hello">{name}</span>
        <button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title="Toggle dark mode">
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings">⚙️</button>
        <button className="secondary" onClick={onLogout}>Log out</button>
      </div>
    </header>
  );
}
