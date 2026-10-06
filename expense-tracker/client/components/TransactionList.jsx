import React from 'react';
import { formatCurrency, formatDate, categoryIcon } from '../services/constants.js';

function SortHeader({ label, field, sort, onSort, align }) {
  const active = sort === field || sort === `-${field}`;
  const arrow = !active ? '↕' : sort.startsWith('-') ? '↓' : '↑';
  return (
    <th style={{ textAlign: align }} aria-sort={active ? (sort.startsWith('-') ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="th-btn" onClick={() => onSort(sort === `-${field}` ? field : `-${field}`)}>
        {label} <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  );
}

function Pagination({ page, pages, total, pageSize, onPageChange }) {
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  // show: 1 … current-1 current current+1 … last
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted small">Showing {from}–{to} of {total}</span>
      <div className="pages">
        <button className="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>‹ Prev</button>
        {nums.map((n, i) => (
          <React.Fragment key={n}>
            {i > 0 && n - nums[i - 1] > 1 && <span className="muted">…</span>}
            <button className={n === page ? 'page-btn current' : 'page-btn secondary'} aria-current={n === page ? 'page' : undefined} onClick={() => onPageChange(n)}>
              {n}
            </button>
          </React.Fragment>
        ))}
        <button className="secondary" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>Next ›</button>
      </div>
    </nav>
  );
}

export default function TransactionList({
  transactions, currency, loading, total, page, pages, pageSize, sort,
  onSort, onPageChange, onEdit, onDelete, hasFilters, onClearFilters, onAdd,
}) {
  // first load: show grey placeholder rows
  if (loading && transactions.length === 0) {
    return (
      <div className="panel" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton sk-row" />)}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="panel empty-state">
        <div className="empty-icon" aria-hidden="true">{hasFilters ? '🔎' : '🧾'}</div>
        {hasFilters ? (
          <>
            <h3>No matching transactions</h3>
            <p className="muted">Try a different search or remove some filters.</p>
            <button className="secondary" onClick={onClearFilters}>Clear filters</button>
          </>
        ) : (
          <>
            <h3>No transactions yet</h3>
            <p className="muted">Add your first income or expense to start tracking.</p>
            <button onClick={onAdd}>+ Add your first transaction</button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={`panel list-panel ${loading ? 'is-loading' : ''}`}>
      <table className="ledger-table">
        <caption className="sr-only">Your transactions</caption>
        <thead>
          <tr>
            <SortHeader label="Date" field="date" sort={sort} onSort={onSort} />
            <th>Title</th>
            <th>Category</th>
            <SortHeader label="Amount" field="amount" sort={sort} onSort={onSort} align="right" />
            <th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t._id}>
              <td data-label="Date" className="nowrap">{formatDate(t.date)}</td>
              <td data-label="Title">
                <div className="tx-title">{t.title}</div>
                {t.notes && <div className="tx-notes">{t.notes}</div>}
              </td>
              <td data-label="Category"><span className="pill"><span aria-hidden="true">{categoryIcon(t.category)}</span> {t.category}</span></td>
              <td data-label="Amount" className={`amount ${t.type}`}>
                {t.type === 'expense' ? '−' : '+'}{formatCurrency(t.amount, currency)}
              </td>
              <td className="row-actions">
                <button className="icon-btn" onClick={() => onEdit(t)} aria-label={`Edit ${t.title}`} title="Edit">✏️</button>
                <button className="icon-btn" onClick={() => onDelete(t)} aria-label={`Delete ${t.title}`} title="Delete">🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} pages={pages} total={total} pageSize={pageSize} onPageChange={onPageChange} />
    </div>
  );
}
