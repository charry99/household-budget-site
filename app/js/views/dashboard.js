// views/dashboard.js — the hearthside overview: this month at a glance,
// six-month income vs spending, where the money went, bills coming due,
// goal progress and the latest entries in the ledger.

import {
  getState, currentMonthKey, monthTotals, categorySpend, totalBalance,
  savingsBalance, upcomingBills, recentTransactions, savingsRate,
} from '../store.js';
import { money, moneySigned, monthLabel, monthLabelLong, lastNMonthKeys, categoryOf, shortDate } from '../format.js';
import { groupedBars, donutChart, progressBar } from '../charts.js';
import { statCard, esc } from '../ui.js';

export function renderDashboard(root) {
  const state = getState();
  const key = currentMonthKey();
  const totals = monthTotals(key);
  const rate = savingsRate(key);
  const spend = categorySpend(key);
  const keys = lastNMonthKeys(6, key);
  const incomeSeries = keys.map((k) => monthTotals(k).income);
  const spentSeries = keys.map((k) => monthTotals(k).spent);
  const labels = keys.map((k) => monthLabel(k).split(' ')[0]);

  const slices = Object.entries(spend)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([cat, v]) => ({ name: categoryOf(cat).name, value: v, color: categoryOf(cat).color }));

  const budgetRows = Object.entries(state.budgets)
    .map(([cat, budget]) => ({ cat, budget, spent: spend[cat] || 0 }))
    .filter((r) => r.budget > 0)
    .sort((a, b) => (b.spent / b.budget) - (a.spent / a.budget))
    .slice(0, 6);

  const bills = upcomingBills(10).slice(0, 5);
  const goals = state.goals.slice(0, 3);
  const recent = recentTransactions(6);

  root.innerHTML = `
    <div class="page-head">
      <h1>${esc(state.household)}</h1>
      <p>${esc(monthLabelLong(key))} — the month so far, in one look.</p>
      <span class="spacer"></span>
      <a class="btn" href="#/ledger">+ Add transaction</a>
    </div>

    <div class="grid grid-4">
      ${statCard('All accounts', money(totalBalance()), 'Checking, savings and cash together')}
      ${statCard('Income this month', money(totals.income), `of ${money(state.monthlyIncome)} expected`)}
      ${statCard('Spent this month', money(totals.spent), totals.net >= 0
        ? `<span class="up">${money(totals.net)} left</span> of income`
        : `<span class="down">${money(-totals.net)} over</span> income`)}
      ${statCard('Savings rate', rate.toFixed(0) + '%', `Rainy-day fund: <b>${money(savingsBalance())}</b>`)}
    </div>

    <div class="grid grid-main mt">
      <div class="card">
        <h2>Income vs spending — last 6 months</h2>
        ${groupedBars({ labels, seriesA: incomeSeries, seriesB: spentSeries, nameA: 'Income', nameB: 'Spending', colorA: '#14655a', colorB: '#e09a2b', format: (v) => money(v) })}
      </div>
      <div class="card">
        <h2>Coming due</h2>
        ${bills.length ? `<ul class="list">${bills.map((b) => `
          <li><span class="dot" style="background:${categoryOf(b.category).color}"></span>
            <span class="grow"><span class="title">${esc(b.name)}</span><br>
            <span class="sub">${b.inDays === 0 ? 'Due today' : b.inDays === 1 ? 'Due tomorrow' : 'Due in ' + b.inDays + ' days'} · ${esc(shortDate(b.dueDate.toISOString().slice(0, 10)))}</span></span>
            ${b.paid ? '<span class="tag paid">Paid</span>' : `<b>${money(b.amount)}</b>`}
          </li>`).join('')}</ul>`
        : '<p class="empty-note">Nothing due in the next ten days. The kettle can rest.</p>'}
        <p class="mt"><a href="#/bills">Open the bills calendar →</a></p>
      </div>
    </div>

    <div class="grid grid-2 mt">
      <div class="card">
        <h2>Where the money went</h2>
        ${slices.length ? donutChart({ slices, centerLabel: 'Spent', centerValue: money(totals.spent), format: (v) => money(v) })
          : '<p class="empty-note">No spending recorded yet this month.</p>'}
      </div>
      <div class="card">
        <h2>Budget health</h2>
        ${budgetRows.map((r) => {
          const ratio = r.spent / r.budget;
          const tone = ratio > 1 ? 'rose' : ratio > 0.85 ? 'amber' : '';
          return `<div class="budget-row"><div class="head">
            <span class="dot" style="background:${categoryOf(r.cat).color}"></span>
            <span class="name">${esc(categoryOf(r.cat).name)}</span>
            <span class="figs">${money(r.spent)} of ${money(r.budget)}${ratio > 1 ? ` · <span class="over">${money(r.spent - r.budget)} over</span>` : ''}</span></div>
            ${progressBar(ratio, tone)}</div>`;
        }).join('')}
        <p class="mt"><a href="#/planner">Adjust the plan →</a></p>
      </div>
    </div>

    <div class="grid grid-2 mt">
      <div class="card">
        <h2>Savings goals</h2>
        ${goals.map((g) => `
          <div class="budget-row"><div class="head"><span class="name">${esc(g.name)}</span>
            <span class="figs">${money(g.saved)} of ${money(g.target)}</span></div>
            ${progressBar(g.saved / g.target, g.saved >= g.target ? 'green' : 'amber')}
          </div>`).join('')}
        <p class="mt"><a href="#/goals">All goals →</a></p>
      </div>
      <div class="card">
        <h2>Latest in the ledger</h2>
        <ul class="list">${recent.map((t) => `
          <li><span class="dot" style="background:${categoryOf(t.category).color}"></span>
            <span class="grow"><span class="title">${esc(t.desc)}</span><br>
            <span class="sub">${esc(shortDate(t.date))} · ${esc(categoryOf(t.category).name)}</span></span>
            <b class="${t.amount >= 0 ? 'up' : ''}">${moneySigned(t.amount)}</b></li>`).join('')}
        </ul>
        <p class="mt"><a href="#/ledger">Full transactions →</a></p>
      </div>
    </div>`;
}
