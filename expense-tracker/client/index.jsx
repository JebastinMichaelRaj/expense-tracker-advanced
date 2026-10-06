import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initTheme } from './services/theme';
import './App.css';

initTheme(); // apply saved light/dark mode before the first paint

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
