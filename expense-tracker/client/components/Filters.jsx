import React from 'react';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES, categoryIcon, todayISO } from '../services/constants.js';

export const emptyFilters = { search: '', type: '', category: '', from: '', to: '', minAmount: '', maxAmount: '' };

export default function Filters({ filters, onChange, onClear }) {
  const set = (field, value) => onChange({ ...filters, [field]: value });

  function setType(type) {
    // drop the category if it doesn't belong to the newly chosen type
    const allowed = type === 'income' ? INCOME_CATEGORIES : type === 'expense' ? EXPENSE_CATEGORIES : null;
    onChange({ ...filters, type, category: allowed && !allowed.includes(filters.category) ? '' : filters.category });
  }

  function thisMonth() {
    onChange({ ...filters, from: `${todayISO().slice(0, 7)}-01`, to: todayISO() });
  }

  const advancedCount = ['category', 'from', 'to', 'minAmount', 'maxAmount'].filter((k) => filters[k]).length;
  const anyActive = Object.values(filters).some(Boolean);
  const showIncome = filters.type !== 'expense';
  const showExpense = filters.type !== 'income';

  return (
    <div className="filters">
      <div className="filters-row">
        <div className="search-box">
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            aria-label="Search transactions"
            placeholder="Search title or notes…"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </div>
        <div className="chips" role="group" aria-label="Filter by type">
          {[['', 'All'], ['income', 'Income'], ['expense', 'Expense']].map(([value, label]) => (
            <button key={label} type="button" className={`chip ${filters.type === value ? 'active' : ''}`} aria-pressed={filters.type === value} onClick={() => setType(value)}>
              {label}
            </button>
          ))}
        </div>
        {anyActive && (
          <button type="button" className="link-btn" onClick={onClear}>Clear filters</button>
        )}
      </div>

      <details className="more-filters">
        <summary>More filters{advancedCount > 0 && <span className="badge">{advancedCount}</span>}</summary>
        <div className="filters-grid">
          <div>
            <label htmlFor="f-category">Category</label>
            <select id="f-category" value={filters.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">All categories</option>
              {showIncome && (
                <optgroup label="Income">
                  {INCOME_CATEGORIES.map((c) => <option key={c} value={c}>{categoryIcon(c)} {c}</option>)}
                </optgroup>
              )}
              {showExpense && (
                <optgroup label="Expense">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{categoryIcon(c)} {c}</option>)}
                </optgroup>
              )}
            </select>
          </div>
          <div>
            <label htmlFor="f-from">From</label>
            <input id="f-from" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set('from', e.target.value)} />
          </div>
          <div>
            <label htmlFor="f-to">To</label>
            <input id="f-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set('to', e.target.value)} />
          </div>
          <div>
            <label htmlFor="f-min">Min amount</label>
            <input id="f-min" type="number" min="0" value={filters.minAmount} onChange={(e) => set('minAmount', e.target.value)} />
          </div>
          <div>
            <label htmlFor="f-max">Max amount</label>
            <input id="f-max" type="number" min="0" value={filters.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} />
          </div>
        </div>
        <button type="button" className="link-btn" onClick={thisMonth}>Only this month</button>
      </details>
    </div>
  );
}
