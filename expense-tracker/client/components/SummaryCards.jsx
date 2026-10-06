import React from 'react';
import { formatCurrency } from '../services/constants.js';

const pct = (spent, budget) => (budget > 0 ? (spent / budget) * 100 : 0);

export function SummaryCards({ totalIncome, totalExpenses, monthlySpending, currency, loading }) {
  const cards = [
    { icon: '💰', label: 'Total income', value: totalIncome, cls: 'income' },
    { icon: '📉', label: 'Total expenses', value: totalExpenses, cls: 'expense' },
    { icon: '📅', label: 'Spent this month', value: monthlySpending, cls: 'expense' },
  ];
  return (
    <>
      {cards.map((c) => (
        <div key={c.label} className={`summary-card ${c.cls}`}>
          <div className="label"><span aria-hidden="true">{c.icon}</span> {c.label}</div>
          {loading ? <div className="skeleton sk-value" /> : <div className="value">{formatCurrency(c.value, currency)}</div>}
        </div>
      ))}
    </>
  );
}

// Shows how much of the monthly budget is used. Green -> gold (80%+) -> red (over budget)
export function BudgetCard({ spent, budget, currency, loading, onSetup }) {
  if (!budget) {
    return (
      <div className="summary-card budget empty">
        <div className="label"><span aria-hidden="true">🎯</span> Monthly budget</div>
        <p className="muted small">Set a budget and get a warning before you overspend.</p>
        <button className="secondary small-btn" onClick={onSetup}>Set budget</button>
      </div>
    );
  }
  const used = pct(spent, budget);
  const state = used >= 100 ? 'over' : used >= 80 ? 'warn' : 'ok';
  return (
    <div className={`summary-card budget ${state}`}>
      <div className="label"><span aria-hidden="true">🎯</span> Monthly budget</div>
      {loading ? (
        <div className="skeleton sk-value" />
      ) : (
        <>
          <div className="value">{Math.round(used)}%</div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(used))}
            aria-label="Budget used"
          >
            <span style={{ width: `${Math.min(100, used)}%` }} />
          </div>
          <p className="muted small">
            {state === 'over'
              ? `Over by ${formatCurrency(spent - budget, currency)}`
              : `${formatCurrency(budget - spent, currency)} left of ${formatCurrency(budget, currency)}`}
          </p>
        </>
      )}
    </div>
  );
}
