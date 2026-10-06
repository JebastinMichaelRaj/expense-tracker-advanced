import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../services/AuthContext';
import { transactionApi } from '../services/api';
import { useDebounce } from '../services/hooks';
import { formatCurrency, todayISO } from '../services/constants';
import { notify, showError, confirmDelete, confirmLogout, budgetExceeded } from '../services/alert';
import TopBar from '../components/TopBar';
import Modal from '../components/Modal';
import SettingsModal from '../components/SettingsModal';
import { SummaryCards, BudgetCard } from '../components/SummaryCards';
import TransactionForm from '../components/TransactionForm';
import TransactionList from '../components/TransactionList';
import Filters, { emptyFilters } from '../components/Filters';
import CategoryPieChart from '../charts/CategoryPieChart';
import IncomeExpenseChart from '../charts/IncomeExpenseChart';

const PAGE_SIZE = 8;
const emptySummary = { totalIncome: 0, totalExpenses: 0, balance: 0, savingsRate: 0, categoryBreakdown: [] };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { user, setUser, logout } = useAuth();
  const currency = user?.currency || 'USD';
  const budget = user?.monthlyBudget || 0;
  const month = todayISO().slice(0, 7);

  // ---- state ----
  const [filters, setFilters] = useState(emptyFilters);
  const debouncedFilters = useDebounce(filters, 350); // wait until the user stops typing
  const [sort, setSort] = useState('-date');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0); // bump this number to force a reload
  const [tx, setTx] = useState({ items: [], total: 0, pages: 1 });
  const [txLoading, setTxLoading] = useState(true);
  const [summary, setSummary] = useState(emptySummary);
  const [monthSummary, setMonthSummary] = useState(emptySummary);
  const [trend, setTrend] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modal, setModal] = useState(null); // null | { kind: 'tx', editing } | { kind: 'settings' }
  const latestRequest = useRef(0);

  const hasFilters = Object.values(filters).some(Boolean);

  function toParams(f) {
    const params = {};
    Object.entries(f).forEach(([k, v]) => v && (params[k] = v));
    return params;
  }

  // ---- loading data ----
  useEffect(() => {
    // "latestRequest" ignores answers from older requests that arrive late (race condition fix)
    const id = ++latestRequest.current;
    setTxLoading(true);
    transactionApi
      .list({ ...toParams(debouncedFilters), page, limit: PAGE_SIZE, sort })
      .then((res) => {
        if (id !== latestRequest.current) return;
        if (page > res.pages) return setPage(res.pages); // e.g. we just deleted the last row of the last page
        setTx({ items: res.data, total: res.total, pages: res.pages });
        setLoadError('');
        setTxLoading(false);
      })
      .catch((e) => {
        if (id !== latestRequest.current) return;
        setLoadError(e.message);
        setTxLoading(false);
      });
  }, [debouncedFilters, page, sort, refreshKey]);

  const loadSummary = useCallback(async () => {
    try {
      const [all, thisMonth, trends] = await Promise.all([
        transactionApi.summary(),
        transactionApi.summary({ month }),
        transactionApi.trends({ months: 6 }),
      ]);
      setSummary(all.data);
      setMonthSummary(thisMonth.data);
      setTrend(trends.data);
      setLoadError('');
      return thisMonth.data;
    } catch (e) {
      setLoadError(e.message);
      return null;
    } finally {
      setSummaryLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  function retry() {
    setLoadError('');
    setRefreshKey((k) => k + 1);
    loadSummary();
  }

  // ---- budget alerts ----
  function checkBudget(before, after) {
    if (!budget) return;
    const was = (before / budget) * 100;
    const now = (after / budget) * 100;
    if (was < 100 && now >= 100) {
      budgetExceeded(formatCurrency(after, currency), formatCurrency(budget, currency), formatCurrency(after - budget, currency));
    } else if (was < 80 && now >= 80 && now < 100) {
      notify.warning(`Careful — you have used ${Math.round(now)}% of this month's budget`);
    }
  }

  // ---- actions ----
  async function handleSave(payload) {
    const editing = modal?.editing;
    const before = monthSummary.totalExpenses;
    // If this throws, TransactionForm shows the message and keeps the form open
    if (editing) await transactionApi.update(editing._id, payload);
    else await transactionApi.create(payload);

    setModal(null);
    notify.success(editing ? 'Transaction updated' : 'Transaction added');
    setPage(1);
    setRefreshKey((k) => k + 1);
    const m = await loadSummary();
    if (m) checkBudget(before, m.totalExpenses);
  }

  async function handleDelete(t) {
    const sign = t.type === 'expense' ? '−' : '+';
    if (!(await confirmDelete(t, `${sign}${formatCurrency(t.amount, currency)}`))) return;
    try {
      await transactionApi.remove(t._id);
      notify.success('Transaction deleted');
      setRefreshKey((k) => k + 1);
      loadSummary();
    } catch (e) {
      showError('Could not delete', e.message);
    }
  }

  async function handleExport() {
    if (tx.total === 0) return notify.info('There is nothing to export yet');
    try {
      await transactionApi.exportCsv({ ...toParams(debouncedFilters), sort });
      notify.success(hasFilters ? 'Filtered transactions exported' : 'All transactions exported');
    } catch (e) {
      showError('Export failed', e.message);
    }
  }

  async function handleLogout() {
    if (!(await confirmLogout())) return;
    logout();
    notify.success('You have been signed out');
  }

  function clearFilters() {
    setFilters(emptyFilters);
    setPage(1);
  }

  return (
    <div className="app-shell">
      <TopBar name={user?.name} onSettings={() => setModal({ kind: 'settings' })} onLogout={handleLogout} />

      <section className="ledger-tape" aria-label="Balance">
        <div className="tape-main">
          <p className="eyebrow">{greeting()}, {user?.name?.split(' ')[0]}</p>
          <p className="balance-label">Your running balance</p>
          <p className="balance">{summaryLoading ? '—' : formatCurrency(summary.balance, currency)}</p>
          {!summaryLoading && summary.totalIncome > 0 && (
            <p className="tape-note">
              You have kept <b>{summary.savingsRate}%</b> of everything you earned.
            </p>
          )}
        </div>
        <button className="add-btn" onClick={() => setModal({ kind: 'tx', editing: null })}>+ Add transaction</button>
      </section>

      {loadError && (
        <div className="banner" role="alert">
          <span>⚠️ {loadError}</span>
          <button className="secondary small-btn" onClick={retry}>Retry</button>
        </div>
      )}

      <div className="summary-grid">
        <SummaryCards
          totalIncome={summary.totalIncome}
          totalExpenses={summary.totalExpenses}
          monthlySpending={monthSummary.totalExpenses}
          currency={currency}
          loading={summaryLoading}
        />
        <BudgetCard
          spent={monthSummary.totalExpenses}
          budget={budget}
          currency={currency}
          loading={summaryLoading}
          onSetup={() => setModal({ kind: 'settings' })}
        />
      </div>

      <h2 className="section-title">Reports</h2>
      <div className="reports-grid">
        <div className="panel">
          <p className="chart-title">Where your money goes</p>
          <CategoryPieChart data={summary.categoryBreakdown} currency={currency} />
        </div>
        <div className="panel">
          <p className="chart-title">Income vs expenses · last 6 months</p>
          <IncomeExpenseChart monthly={trend} currency={currency} />
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">Transaction history</h2>
        <button className="secondary" onClick={handleExport}>⬇ Export CSV</button>
      </div>
      <Filters
        filters={filters}
        onChange={(f) => {
          setFilters(f);
          setPage(1);
        }}
        onClear={clearFilters}
      />
      <TransactionList
        transactions={tx.items}
        currency={currency}
        loading={txLoading}
        total={tx.total}
        page={page}
        pages={tx.pages}
        pageSize={PAGE_SIZE}
        sort={sort}
        onSort={(s) => {
          setSort(s);
          setPage(1);
        }}
        onPageChange={setPage}
        onEdit={(t) => setModal({ kind: 'tx', editing: t })}
        onDelete={handleDelete}
        hasFilters={hasFilters}
        onClearFilters={clearFilters}
        onAdd={() => setModal({ kind: 'tx', editing: null })}
      />

      <button className="fab" aria-label="Add transaction" onClick={() => setModal({ kind: 'tx', editing: null })}>+</button>

      {modal?.kind === 'tx' && (
        <Modal title={modal.editing ? 'Edit transaction' : 'Add transaction'} onClose={() => setModal(null)}>
          <TransactionForm editing={modal.editing} currency={currency} onSubmit={handleSave} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal?.kind === 'settings' && (
        <SettingsModal user={user} onSaved={setUser} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
