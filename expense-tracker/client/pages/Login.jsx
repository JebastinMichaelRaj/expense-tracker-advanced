import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { notify, showError } from '../services/alert';
import PasswordInput from '../components/PasswordInput';
import AuthShell from '../components/AuthShell';

export default function Login() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />; // already signed in

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      notify.success(`Welcome back, ${u.name.split(' ')[0]}!`);
    } catch (err) {
      showError('Sign in failed', err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your money at a glance.">
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button type="submit" disabled={busy} className="block">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">No account? <Link to="/register">Create one</Link></p>
    </AuthShell>
  );
}
