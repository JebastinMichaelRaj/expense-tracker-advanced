import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';

function FullScreenMessage({ children }) {
  return <div className="center-screen">{children}</div>;
}

function PrivateRoute({ children }) {
  const { user, loading, offline, retry } = useAuth();

  // Free hosting can take ~30s to wake up, so show a spinner instead of a blank page
  if (loading) {
    return (
      <FullScreenMessage>
        <div className="spinner" aria-hidden="true" />
        <p className="muted" role="status">Loading your ledger… the server may take a few seconds to wake up.</p>
      </FullScreenMessage>
    );
  }
  if (offline) {
    return (
      <FullScreenMessage>
        <div className="empty-icon" aria-hidden="true">📡</div>
        <h1>Can't reach the server</h1>
        <p className="muted">Check your internet connection, then try again.</p>
        <button onClick={retry}>Try again</button>
      </FullScreenMessage>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
