import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { formatCurrency, formatCompact, formatMonth } from '../services/constants.js';

export default function IncomeExpenseChart({ monthly, currency }) {
  const hasData = monthly && monthly.some((m) => m.income > 0 || m.expenses > 0);
  if (!hasData) {
    return <p className="muted chart-empty">Add transactions to see your monthly trend.</p>;
  }
  const tick = { fontFamily: 'IBM Plex Mono', fontSize: 11, fill: 'var(--ink-soft)' };
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={monthly}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis dataKey="month" tickFormatter={formatMonth} tick={tick} stroke="var(--line)" />
        <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={tick} stroke="var(--line)" width={52} />
        <Tooltip
          labelFormatter={formatMonth}
          formatter={(value) => formatCurrency(value, currency)}
          cursor={{ fill: 'rgba(128,128,128,0.1)' }}
          contentStyle={{ background: 'var(--paper-alt)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)' }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar name="Income" dataKey="income" fill="#1f6f5c" radius={[4, 4, 0, 0]} />
        <Bar name="Expenses" dataKey="expenses" fill="#b5484d" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
