import { useState } from 'react';

// Light/dark mode. Remembered in localStorage; the first time we follow the device setting.
const KEY = 'theme';

function readSaved() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) { /* storage blocked - ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Called once in index.jsx BEFORE React renders, so there is no white flash in dark mode
export function initTheme() {
  document.documentElement.setAttribute('data-theme', readSaved());
}

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || readSaved());

  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
  }
  return [theme, toggle];
}
