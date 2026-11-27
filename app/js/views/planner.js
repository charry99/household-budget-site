// views/planner.js — the monthly plan: set a budget per category, watch the
// month fill each envelope, and keep the 50/30/20 balance in view.

import {
  getState, currentMonthKey, categorySpend, budgetTotal,
  setBudget, setMonthlyIncome, needsWantsSavings,
} from '../store.js';
import { money, monthLabelLong, expenseCategories, categoryOf, pct } from '../format.js';
import { progressBar } from '../charts.js';
import { esc, toast } from '../ui.js';

export function renderPlanner(root) {
  const state = getState();
  const key = currentMonthKey();
  const spend = categorySpend(key);
  const total = budgetTotal();
  const unassigned = state.monthlyIncome - total;
  const nws = needsWantsSavings(key);
  const nwsTotal = nws.needs + nws.wants + nws.savings || 1;

  const rows = expenseCategories().map((c) => {
    const budget = state.budgets[c.id] || 0;
    const spent = spend[c.id] || 0;
    const ratio = budget > 0 ? spent / budget : 0;
    const tone = ratio > 1 ? 'rose' : ratio > 0.85 ? 'amber' : '';
    const left = budget - spent;
    return `<div class="budget-row">
      <div class="head">
        <span class="dot" style="background:${c.color}"></span>
        <span class="name">${esc(c.name)}</span>
        <span class="tag">${esc(c.kind)}</span>
        <span class="figs">${money(spent)} spent · ${left >= 0 ? money(left) + ' left' : '<span class="over">' + money(-left) + ' over</span>'}</span>
      </div>
      ${progressBar(ratio, tone)}
      <div style="display:flex;gap:8px;align-items:center;margin-top:8px">
        <label style="font-size:.82rem;color:var(--muted)">Monthly budget $</label>
        <input type="number" min="0" step="10" value="${budget}" data-budget="${c.id}"
          style="width:110px;padding:6px 9px;border:1px solid var(--line);border-radius:8px">
        <button class="btn btn-soft btn-small" data-save-budget="${c.id}" type="button">Set</button>
      </div>
    </div>`;
  }).join('');

  root.innerHTML = `
    <div class="page-head">
      <h1>Budget planner</h1>
      <p>${esc(monthLabelLong(key))} — give every dollar a job before the month spends it for you.</p>
    </div>

    <div class="grid grid-3">
      <div class="card">
        <p class="stat-label">Monthly take-home income</p>
        <div style="display:flex;gap:8px;align-items:center;margin-top:6px">
          <span style="font-weight:700">$</span>
          <input id="income-input" type="number" min="0" step="50" value="${state.monthlyIncome}"
            style="width:130px;padding:8px 10px;border:1px solid var(--line);border-radius:9px;font-size:1.05rem">
          <button class="btn btn-small" id="income-save" type="button">Update</button>
        </div>
        <p class="stat-sub">Two paychecks a month, after tax.</p>
      </div>
      <div class="card">
        <p class="stat-label">Planned across categories</p>
        <p class="stat-value">${money(total)}</p>
        <p class="stat-sub">${pct(total, state.monthlyIncome)} of income assigned</p>
      </div>
      <div class="card">
        <p class="stat-label">Left to assign</p>
        <p class="stat-value" style="color:${unassigned < 0 ? 'var(--rose)' : 'var(--teal)'}">${money(unassigned)}</p>
        <p class="stat-sub">${unassigned >= 0 ? 'Unassigned dollars drift — give them a job.' : 'Over-assigned: trim a category or two.'}</p>
      </div>
    </div>

    <div class="card mt">
      <h2>The 50 / 30 / 20 balance</h2>
      <p>A rule of thumb: about half of take-home pay to needs, a third to wants, a fifth to savings and debt. Here is how this month actually split:</p>
      <div class="split-5030" role="img" aria-label="Needs, wants and savings split">
        <span style="background:var(--teal);width:${(nws.needs / nwsTotal * 100).toFixed(1)}%">Needs ${pct(nws.needs, nwsTotal)}</span>
        <span style="background:var(--amber);width:${(nws.wants / nwsTotal * 100).toFixed(1)}%">Wants ${pct(nws.wants, nwsTotal)}</span>
        <span style="background:var(--teal-deep);width:${(nws.savings / nwsTotal * 100).toFixed(1)}%">Save ${pct(nws.savings, nwsTotal)}</span>
      </div>
      <div class="legend">
        <span><span class="swatch" style="background:var(--teal)"></span>Needs ${money(nws.needs)}</span>
        <span><span class="swatch" style="background:var(--amber)"></span>Wants ${money(nws.wants)}</span>
        <span><span class="swatch" style="background:var(--teal-deep)"></span>Savings ${money(nws.savings)}</span>
      </div>
    </div>

    <div class="card mt">
      <h2>Category envelopes</h2>
      <p><small>Bars show this month's spending against each envelope. Change a figure and press Set — the plan saves on this device.</small></p>
      ${rows}
    </div>`;

  root.querySelector('#income-save').addEventListener('click', () => {
    const v = Number(root.querySelector('#income-input').value);
    if (Number.isFinite(v) && v >= 0) {
      setMonthlyIncome(v);
      toast('Monthly income updated to ' + money(v));
      renderPlanner(root);
    }
  });

  root.querySelectorAll('[data-save-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-save-budget');
      const input = root.querySelector(`[data-budget="${cat}"]`);
      const v = Number(input.value);
      if (Number.isFinite(v) && v >= 0) {
        setBudget(cat, v);
        toast(categoryOf(cat).name + ' budget set to ' + money(v));
        renderPlanner(root);
      }
    });
  });
}
