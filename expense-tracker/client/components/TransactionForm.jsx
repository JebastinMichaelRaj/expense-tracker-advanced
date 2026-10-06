import React, { useState } from 'react';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES, categoryIcon, currencySymbol, todayISO } from '../services/constants.js';

// Lives inside a Modal. `onSubmit` must return a promise: if it fails we KEEP what the user typed
// and show the error (before, the form was cleared even when saving failed).
export default function TransactionForm({ editing, currency, onSubmit, onCancel }) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          title: editing.title,
          amount: String(editing.amount),
          type: editing.type,
          category: editing.category,
          date: editing.date.slice(0, 10),
          notes: editing.notes || '',
        }
      : { title: '', amount: '', type: 'expense', category: 'Food', date: todayISO(), notes: '' }
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function setType(type) {
    const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm({ ...form, type, category: cats.includes(form.category) ? form.category : cats[0] });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const amount = Number(form.amount);
    if (!form.title.trim()) return setError('Please enter a title');
    if (!Number.isFinite(amount) || amount <= 0) return setError('Amount must be a number greater than 0');
    if (form.date > todayISO(1)) return setError('The date cannot be in the future');

    setBusy(true);
    try {
      await onSubmit({ ...form, title: form.title.trim(), amount });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="segmented" role="group" aria-label="Transaction type">
        <button type="button" className={form.type === 'expense' ? 'active expense' : ''} aria-pressed={form.type === 'expense'} onClick={() => setType('expense')}>
          − Expense
        </button>
        <button type="button" className={form.type === 'income' ? 'active income' : ''} aria-pressed={form.type === 'income'} onClick={() => setType('income')}>
          + Income
        </button>
      </div>

      <div className="field">
        <label htmlFor="amount">Amount</label>
        <div className="input-prefix">
          <span>{currencySymbol(currency)}</span>
          <input id="amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" value={form.amount} onChange={set('amount')} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" maxLength={100} placeholder={form.type === 'income' ? 'e.g. March salary' : 'e.g. Lunch with friends'} value={form.title} onChange={set('title')} />
      </div>

      <div className="two-col">
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" value={form.category} onChange={set('category')}>
            {categories.map((c) => (
              <option key={c} value={c}>{categoryIcon(c)} {c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" max={todayISO()} value={form.date} onChange={set('date')} />
          <div className="quick-dates">
            <button type="button" className="link-btn" onClick={() => setForm({ ...form, date: todayISO() })}>Today</button>
            <button type="button" className="link-btn" onClick={() => setForm({ ...form, date: todayISO(-1) })}>Yesterday</button>
          </div>
        </div>
      </div>

      <div className="field">
        <label htmlFor="notes">Notes <span className="muted">(optional)</span></label>
        <textarea id="notes" rows={2} maxLength={300} value={form.notes} onChange={set('notes')} />
      </div>

      {error && <p className="error-text" role="alert">{error}</p>}

      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add transaction'}</button>
      </div>
    </form>
  );
}
