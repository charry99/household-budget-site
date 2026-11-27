// store.js — the ledger book: state, localStorage persistence and every total
// the views ask for (month sums, category sums, balances, goal pace).

import { buildSeed } from './seed.js';
import { monthKey, todayIso, addMonthsKey, categoryOf } from './format.js';

const KEY = 'hearthledger-v1';
let state = null;
const listeners = new Set();

export function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.transactions)) {
        state = parsed;
        return state;
      }
    }
  } catch (e) { /* fall through to seed */ }
  state = buildSeed();
  save();
  return state;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  for (const fn of listeners) fn(state);
}

export function onChange(fn) { listeners.add(fn); }

export function resetDemo() {
  state = buildSeed();
  save();
}

export function getState() { return load(); }

/* ---------- mutations ---------- */

let uidSeq = 1000;
function uid(prefix) { return prefix + (++uidSeq) + Date.now().toString(36); }

export function addTransaction(tx) {
  state.transactions.push({ id: uid('t'), ...tx });
  state.transactions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  save();
}

export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  save();
}

export function setBudget(category, amount) {
  state.budgets[category] = Math.max(0, amount);
  save();
}

export function setMonthlyIncome(amount) {
  state.monthlyIncome = Math.max(0, amount);
  save();
}

export function addGoal(goal) {
  state.goals.push({ id: uid('g'), saved: 0, ...goal });
  save();
}

export function contributeGoal(id, amount) {
  const g = state.goals.find((x) => x.id === id);
  if (!g) return;
  g.saved = Math.min(g.target, g.saved + amount);
  save();
}

export function deleteGoal(id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  save();
}

export function addBill(bill) {
  state.bills.push({ id: uid('b'), paidMonths: [], ...bill });
  save();
}

export function toggleBillPaid(id, key) {
  const b = state.bills.find((x) => x.id === id);
  if (!b) return;
  const i = b.paidMonths.indexOf(key);
  if (i >= 0) b.paidMonths.splice(i, 1); else b.paidMonths.push(key);
  save();
}

export function deleteBill(id) {
  state.bills = state.bills.filter((b) => b.id !== id);
  save();
}

/* ---------- derived figures ---------- */

export function currentMonthKey() { return monthKey(new Date()); }

export function txInMonth(key) {
  return state.transactions.filter((t) => t.date.startsWith(key));
}

export function monthTotals(key) {
  let income = 0, spent = 0;
  for (const t of txInMonth(key)) {
    if (t.amount >= 0) income += t.amount; else spent += -t.amount;
  }
  return { income, spent, net: income - spent };
}

export function categorySpend(key) {
  const sums = {};
  for (const t of txInMonth(key)) {
    if (t.amount < 0) sums[t.category] = (sums[t.category] || 0) + (-t.amount);
  }
  return sums;
}

export function accountBalance(accountId) {
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) return 0;
  let bal = acc.opening;
  for (const t of state.transactions) {
    if (t.account === accountId) bal += t.amount;
  }
  return bal;
}

export function totalBalance() {
  let total = 0;
  for (const a of state.accounts) total += a.opening;
  for (const t of state.transactions) {
    // A savings transfer moves money between our own accounts: it is not
    // household income or spending, so it leaves the total unchanged.
    if (t.category === 'savings') continue;
    total += t.amount;
  }
  return total;
}

export function savingsBalance() {
  const acc = state.accounts.find((a) => a.id === 'savings');
  let bal = acc ? acc.opening : 0;
  for (const t of state.transactions) {
    if (t.category === 'savings') bal += -t.amount;
  }
  return bal;
}

export function budgetTotal() {
  return Object.values(state.budgets).reduce((s, n) => s + n, 0);
}

export function needsWantsSavings(key) {
  const spend = categorySpend(key);
  const out = { needs: 0, wants: 0, savings: 0 };
  for (const [cat, amt] of Object.entries(spend)) {
    const kind = categoryOf(cat).kind;
    if (kind === 'needs') out.needs += amt;
    else if (kind === 'savings') out.savings += amt;
    else out.wants += amt;
  }
  return out;
}

export function upcomingBills(days = 10) {
  const today = new Date();
  const out = [];
  for (const b of state.bills) {
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), b.dueDay);
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, b.dueDay);
    const due = thisMonth >= new Date(today.getFullYear(), today.getMonth(), today.getDate()) ? thisMonth : nextMonth;
    const diff = Math.round((due - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
    if (diff <= days) {
      out.push({ ...b, dueDate: due, inDays: diff, paid: b.paidMonths.includes(monthKey(due)) });
    }
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

export function billsDueInMonth(key) {
  return state.bills
    .map((b) => ({ ...b, paid: b.paidMonths.includes(key) }))
    .sort((a, b) => a.dueDay - b.dueDay);
}

export function goalPace(goal) {
  const remaining = Math.max(0, goal.target - goal.saved);
  const now = new Date();
  const target = new Date(goal.targetDate + 'T12:00:00');
  const months = Math.max(1, Math.round((target - now) / (30.44 * 86400000)));
  return { remaining, monthsLeft: months, perMonth: remaining / months, done: remaining <= 0 };
}

export function recentTransactions(n = 6) {
  return [...state.transactions].reverse().slice(0, n);
}

export function topExpenses(key, n = 5) {
  return txInMonth(key)
    .filter((t) => t.amount < 0)
    .sort((a, b) => a.amount - b.amount)
    .slice(0, n);
}

export function monthOverMonth(key) {
  const cur = monthTotals(key);
  const prev = monthTotals(addMonthsKey(key, -1));
  const change = (a, b) => (b === 0 ? 0 : ((a - b) / b) * 100);
  return {
    spentChange: change(cur.spent, prev.spent),
    incomeChange: change(cur.income, prev.income),
    netChange: cur.net - prev.net,
  };
}

export function savingsRate(key) {
  const { income, net } = monthTotals(key);
  return income > 0 ? (net / income) * 100 : 0;
}

export { todayIso };
