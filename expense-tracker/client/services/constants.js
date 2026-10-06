// Shared constants + small formatting helpers used all over the UI.

export const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Investments', 'Other Income'];
export const EXPENSE_CATEGORIES = ['Food', 'Shopping', 'Travel', 'Rent', 'Bills', 'Entertainment', 'Other Expense'];

// Each category gets an icon and a colour (used in the table and the pie chart)
export const CATEGORY_META = {
  Salary: { icon: '💼', color: '#1f6f5c' },
  Freelancing: { icon: '💻', color: '#3f8f7a' },
  Investments: { icon: '📈', color: '#6e9b8b' },
  'Other Income': { icon: '➕', color: '#8bb5a6' },
  Food: { icon: '🍽️', color: '#c9a24b' },
  Shopping: { icon: '🛍️', color: '#b5484d' },
  Travel: { icon: '🚌', color: '#4f6d8f' },
  Rent: { icon: '🏠', color: '#8a5457' },
  Bills: { icon: '🧾', color: '#d9b36c' },
  Entertainment: { icon: '🎬', color: '#7a6aa8' },
  'Other Expense': { icon: '📦', color: '#7a8683' },
};
export const categoryIcon = (c) => CATEGORY_META[c]?.icon || '📦';
export const categoryColor = (c) => CATEGORY_META[c]?.color || '#7a8683';

// Must match SUPPORTED_CURRENCIES in server/models/User.js
export const CURRENCIES = [
  { code: 'USD', label: 'US Dollar', locale: 'en-US' },
  { code: 'INR', label: 'Indian Rupee', locale: 'en-IN' },
  { code: 'EUR', label: 'Euro', locale: 'de-DE' },
  { code: 'GBP', label: 'British Pound', locale: 'en-GB' },
  { code: 'JPY', label: 'Japanese Yen', locale: 'ja-JP' },
  { code: 'AUD', label: 'Australian Dollar', locale: 'en-AU' },
  { code: 'CAD', label: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'SGD', label: 'Singapore Dollar', locale: 'en-SG' },
  { code: 'AED', label: 'UAE Dirham', locale: 'en-AE' },
];

const localeFor = (currency) => CURRENCIES.find((c) => c.code === currency)?.locale || 'en-US';

export function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat(localeFor(currency), { style: 'currency', currency }).format(amount || 0);
}

// Short form for chart axes: 12.5K, 1.2M
export function formatCompact(amount, currency = 'USD') {
  return new Intl.NumberFormat(localeFor(currency), { notation: 'compact', maximumFractionDigits: 1 }).format(amount || 0);
}

export function currencySymbol(currency = 'USD') {
  const parts = new Intl.NumberFormat(localeFor(currency), { style: 'currency', currency }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value || currency;
}

// Dates are stored as UTC midnight. Showing them in the viewer's timezone would show the
// PREVIOUS day for users west of UTC (e.g. the Americas), so we always format in UTC.
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatMonth(yyyyMm) {
  const [y, m] = yyyyMm.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

// Today's date in the USER's timezone as YYYY-MM-DD (toISOString alone would use UTC and be a day off at night)
export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
