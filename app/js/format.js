// format.js — money, date and percent formatting, plus the category catalogue.

export const CATEGORIES = [
  { id: 'housing',   name: 'Housing',        color: '#14655a', kind: 'needs' },
  { id: 'groceries', name: 'Groceries',      color: '#2e7d4f', kind: 'needs' },
  { id: 'utilities', name: 'Utilities',      color: '#2f6fb2', kind: 'needs' },
  { id: 'transport', name: 'Transport',      color: '#7a5fb0', kind: 'needs' },
  { id: 'health',    name: 'Health',         color: '#c0453e', kind: 'needs' },
  { id: 'kids',      name: 'Kids & school',  color: '#d97b29', kind: 'needs' },
  { id: 'dining',    name: 'Dining out',     color: '#e09a2b', kind: 'wants' },
  { id: 'fun',       name: 'Fun & hobbies',  color: '#b04a8a', kind: 'wants' },
  { id: 'subs',      name: 'Subscriptions',  color: '#5b8a72', kind: 'wants' },
  { id: 'savings',   name: 'Savings',        color: '#0d4a41', kind: 'savings' },
  { id: 'income',    name: 'Income',         color: '#2e7d4f', kind: 'income' },
  { id: 'other',     name: 'Other',          color: '#8a8f7a', kind: 'wants' },
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function categoryOf(id) {
  return byId.get(id) || byId.get('other');
}

export function expenseCategories() {
  return CATEGORIES.filter((c) => c.kind !== 'income');
}

const moneyFmt = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const moneyFmtCents = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export function money(n, cents = false) {
  return (cents ? moneyFmtCents : moneyFmt).format(n);
}

export function moneySigned(n) {
  const s = moneyFmt.format(Math.abs(n));
  return n < 0 ? '−' + s : '+' + s;
}

export function pct(part, whole, digits = 0) {
  if (!whole) return '0%';
  return ((part / whole) * 100).toFixed(digits) + '%';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

export function monthKey(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return MONTHS[m - 1] + ' ' + y;
}

export function monthLabelLong(key) {
  const [y, m] = key.split('-').map(Number);
  return MONTHS_LONG[m - 1] + ' ' + y;
}

export function shortDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return MONTHS[d.getMonth()] + ' ' + d.getDate();
}

export function fullDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

export function isoOf(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
    '-' + String(date.getDate()).padStart(2, '0');
}

export function todayIso() {
  return isoOf(new Date());
}

export function addMonthsKey(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
}

export function lastNMonthKeys(n, fromKey) {
  const keys = [];
  for (let i = n - 1; i >= 0; i--) keys.push(addMonthsKey(fromKey, -i));
  return keys;
}

export function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}
