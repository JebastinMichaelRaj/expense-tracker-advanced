import React, { useState } from 'react';
import Modal from './Modal';
import { authApi } from '../services/api';
import { CURRENCIES, currencySymbol } from '../services/constants';
import { notify, showError } from '../services/alert';

export default function SettingsModal({ user, onSaved, onClose }) {
  const [profile, setProfile] = useState({ name: user.name, currency: user.currency || 'USD', monthlyBudget: user.monthlyBudget || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');

  async function saveProfile(e) {
    e.preventDefault();
    if (!profile.name.trim()) return showError('Name is required', 'Please enter your name.');
    const budget = profile.monthlyBudget === '' ? 0 : Number(profile.monthlyBudget);
    if (!Number.isFinite(budget) || budget < 0) return showError('Invalid budget', 'Budget must be 0 or more.');
    setBusy('profile');
    try {
      const res = await authApi.updateProfile({ name: profile.name.trim(), currency: profile.currency, monthlyBudget: budget });
      onSaved(res.user);
      notify.success('Settings saved');
      onClose();
    } catch (err) {
      showError('Could not save settings', err.message);
      setBusy('');
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (pw.newPassword.length < 8) return showError('Password too short', 'Your new password needs at least 8 characters.');
    setBusy('password');
    try {
      await authApi.changePassword(pw);
      setPw({ currentPassword: '', newPassword: '' });
      notify.success('Password changed');
    } catch (err) {
      showError('Could not change password', err.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <Modal title="Settings" onClose={onClose}>
      <form onSubmit={saveProfile}>
        <div className="field">
          <label htmlFor="s-name">Your name</label>
          <input id="s-name" maxLength={60} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </div>
        <div className="two-col">
          <div className="field">
            <label htmlFor="s-cur">Currency</label>
            <select id="s-cur" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="s-budget">Monthly budget ({currencySymbol(profile.currency)})</label>
            <input id="s-budget" type="number" min="0" placeholder="0 = no budget" value={profile.monthlyBudget} onChange={(e) => setProfile({ ...profile, monthlyBudget: e.target.value })} />
          </div>
        </div>
        <div className="modal-actions">
          <button type="submit" disabled={busy === 'profile'}>{busy === 'profile' ? 'Saving…' : 'Save settings'}</button>
        </div>
      </form>

      <hr className="divider" />

      <form onSubmit={savePassword}>
        <h3 className="mini-title">Change password</h3>
        <div className="two-col">
          <div className="field">
            <label htmlFor="s-cur-pw">Current password</label>
            <input id="s-cur-pw" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="s-new-pw">New password</label>
            <input id="s-new-pw" type="password" autoComplete="new-password" minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </div>
        </div>
        <div className="modal-actions">
          <button type="submit" className="secondary" disabled={busy === 'password' || !pw.currentPassword || !pw.newPassword}>
            {busy === 'password' ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
