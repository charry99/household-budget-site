// views/reports.js — the story of the last six months: trend, category
// shares, biggest single expenses and how this month compares with the last.

import {
  getState, currentMonthKey, monthTotals, categorySpend, topExpenses,
  monthOverMonth, savingsRate,
} from '../store.js';
import { money, moneySigned, monthLabel, monthLabelLong, lastNMonthKeys, categoryOf, fullDate, pct } from '../format.js';
import { trendLine, progressBar } from '../charts.js';
import { esc, statCard } from '../ui.js';

export function renderReports(root) {
  getState();
  const key = currentMonthKey();
  const keys = lastNMonthKeys(6, key);
  const labels = keys.map((k) => monthLabel(k).split(' ')[0]);
  const netSeries = keys.map((k) => monthTotals(k).net);
  const spentSeries = keys.map((k) => monthTotals(k).spent);
  const mom = monthOverMonth(key);
  const rate = savingsRate(key);

  const spend = categorySpend(key);
  const totalSpent = Object.values(spend).reduce((s, n) => s + n, 0) || 1;
  const catRows = Object.entries(spend)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => {
      const c = categoryOf(cat);
      return `<tr><td><span class="dot" style="background:${c.color};display:inline-block;margin-right:7px"></span>${esc(c.name)}</td>
        <td style="min-width:150px">${progressBar(amt / totalSpent)}</td>
        <td class="num">${pct(amt, totalSpent, 1)}</td><td class="num"><b>${money(amt)}</b></td></tr>`;
    }).join('');

  const monthRows = keys.map((k) => {
    const t = monthTotals(k);
    return `<tr${k === key ? ' style="font-weight:700"' : ''}><td>${esc(monthLabelLong(k))}</td>
      <td class="num">${money(t.income)}</td><td class="num">${money(t.spent)}</td>
      <td class="num ${t.net >= 0 ? 'up' : 'down'}">${moneySigned(t.net)}</td></tr>`;
  }).join('');

  const tops = topExpenses(key, 5);

  const arrow = (v, goodWhenDown) => {
    if (Math.abs(v) < 0.5) return '<span>about the same</span>';
    const up = v > 0;
    const good = goodWhenDown ? !up : up;
    return `<span class="${good ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(v).toFixed(0)}%</span>`;
  };

  root.innerHTML = `
    <div class="page-head">
      <h1>Reports</h1>
      <p>Six months of household money, read like a story.</p>
    </div>

    <div class="grid grid-3">
      ${statCard('Spending vs last month', money(monthTotals(key).spent), arrow(mom.spentChange, true) + ' vs last month')}
      ${statCard('Income vs last month', money(monthTotals(key).income), arrow(mom.incomeChange, false) + ' vs last month')}
      ${statCard('Savings rate', rate.toFixed(0) + '%', rate >= 20 ? 'At or above the 20% rule of thumb' : 'The rule of thumb aims for 20%')}
    </div>

    <div class="grid grid-2 mt">
      <div class="card">
        <h2>Monthly spending trend</h2>
        ${trendLine({ labels, values: spentSeries, color: '#e09a2b', format: (v) => money(v), label: 'Monthly spending trend' })}
      </div>
      <div class="card">
        <h2>Left over each month (income − spending)</h2>
        ${trendLine({ labels, values: netSeries, color: '#14655a', format: (v) => money(v), label: 'Monthly leftover trend' })}
      </div>
    </div>

    <div class="grid grid-2 mt">
      <div class="card">
        <h2>This month by category</h2>
        <table><thead><tr><th>Category</th><th>Share</th><th class="num">%</th><th class="num">Spent</th></tr></thead>
        <tbody>${catRows || '<tr><td colspan="4" class="empty-note">No spending yet this month.</td></tr>'}</tbody></table>
      </div>
      <div class="card">
        <h2>Biggest single expenses</h2>
        ${tops.length ? `<ul class="list">${tops.map((t) => `
          <li><span class="dot" style="background:${categoryOf(t.category).color}"></span>
            <span class="grow"><span class="title">${esc(t.desc)}</span><br>
            <span class="sub">${esc(fullDate(t.date))} · ${esc(categoryOf(t.category).name)}</span></span>
            <b>${money(-t.amount)}</b></li>`).join('')}</ul>`
          : '<p class="empty-note">Nothing spent yet this month.</p>'}
      </div>
    </div>

    <div class="card mt">
      <h2>Month by month</h2>
      <table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Left over</th></tr></thead>
      <tbody>${monthRows}</tbody></table>
      <p class="mt"><small>“Left over” is what stayed in the house after the month's spending — the seed of next month's savings.</small></p>
    </div>`;
}
