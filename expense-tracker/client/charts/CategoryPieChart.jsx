import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatCurrency, categoryColor } from '../services/constants.js';

export default function CategoryPieChart({ data, currency }) {
  if (!data || data.length === 0) {
    return <p className="muted chart-empty">No expenses yet. Add one to see where your money goes.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="amount" nameKey="category" innerRadius={60} outerRadius={95} paddingAngle={2} stroke="none">
          {data.map((entry) => (
            <Cell key={entry.category} fill={categoryColor(entry.category)} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name, item) => [`${formatCurrency(value, currency)} (${item.payload.percentage}%)`, name]}
          contentStyle={{ background: 'var(--paper-alt)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)' }}
          itemStyle={{ color: 'var(--ink)' }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
