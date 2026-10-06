import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { notify, showError } from '../services/alert';
import PasswordInput from '../components/PasswordInput';
import AuthShell from '../components/AuthShell';

// Very simple strength score: length + mix of character types
function strength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return pw.length === 0 ? 0 : Math.max(1, score);
}
const LABELS = ['', 'Weak', 'Okay', 'Good', 'Strong'];

export default function Register() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const score = strength(form.password);
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    if (form.password !== form.confirm) return setError('The two passwords do not match');
    setBusy(true);
    try {
      const u = await register(form.name.trim(), form.email.trim(), form.password);
      notify.success(`Account created. Welcome, ${u.name.split(' ')[0]}!`);
    } catch (err) {
      showError('Could not create account', err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Free, and it takes less than a minute.">
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" required autoComplete="name" maxLength={60} value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" autoComplete="new-password" minLength={8} value={form.password} onChange={set('password')} />
          {form.password && (
            <div className={`strength s${score}`} aria-live="polite">
              <span /><span /><span /><span />
              <em>{LABELS[score]}</em>
            </div>
          )}
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <input id="confirm" type="password" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="block">{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </AuthShell>
  );
}
