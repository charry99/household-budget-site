// views/tools.js — pocket calculators for household decisions: loan payments,
// savings growth, an emergency-fund target and the 50/30/20 split. Every
// figure updates as you type or slide.

import { getState, monthTotals, currentMonthKey } from '../store.js';
import { money } from '../format.js';
import { esc } from '../ui.js';

function loanPayment(principal, annualRatePct, years) {
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  if (principal <= 0 || n <= 0) return { monthly: 0, totalInterest: 0, total: 0 };
  const monthly = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  return { monthly, totalInterest: monthly * n - principal, total: monthly * n };
}

function savingsGrowth(monthly, annualRatePct, years, start = 0) {
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  let bal = start;
  for (let i = 0; i < n; i++) bal = bal * (1 + r) + monthly;
  const paidIn = start + monthly * n;
  return { balance: bal, paidIn, interest: bal - paidIn };
}

export function renderTools(root) {
  const state = getState();
  const essentials = monthTotals(currentMonthKey()).spent;

  root.innerHTML = `
    <div class="page-head">
      <h1>Calculators</h1>
      <p>Small tools for the bigger household decisions. Move a slider, watch the answer change.</p>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h2>Loan payment</h2>
        <p><small>What a loan really costs each month, interest included.</small></p>
        <div class="field"><label>Amount borrowed: <span class="range-val" id="loan-amt-val"></span></label>
          <input type="range" id="loan-amt" min="1000" max="60000" step="500" value="15000"></div>
        <div class="field"><label>Interest rate (APR): <span class="range-val" id="loan-rate-val"></span></label>
          <input type="range" id="loan-rate" min="0" max="20" step="0.25" value="7.5"></div>
        <div class="field"><label>Term: <span class="range-val" id="loan-years-val"></span></label>
          <input type="range" id="loan-years" min="1" max="10" step="1" value="4"></div>
        <p class="stat-label">Monthly payment</p>
        <p class="calc-out" id="loan-out"></p>
        <div class="kv"><span>Total repaid</span><b id="loan-total"></b></div>
        <div class="kv"><span>Of which interest</span><b id="loan-interest"></b></div>
      </div>

      <div class="card">
        <h2>Savings growth</h2>
        <p><small>A steady monthly amount, left to grow with interest.</small></p>
        <div class="field"><label>Save each month: <span class="range-val" id="sav-amt-val"></span></label>
          <input type="range" id="sav-amt" min="25" max="1500" step="25" value="300"></div>
        <div class="field"><label>Interest rate: <span class="range-val" id="sav-rate-val"></span></label>
          <input type="range" id="sav-rate" min="0" max="10" step="0.25" value="3.5"></div>
        <div class="field"><label>For how long: <span class="range-val" id="sav-years-val"></span></label>
          <input type="range" id="sav-years" min="1" max="30" step="1" value="10"></div>
        <p class="stat-label">You would have</p>
        <p class="calc-out" id="sav-out"></p>
        <div class="kv"><span>You put in</span><b id="sav-paid"></b></div>
        <div class="kv"><span>Interest adds</span><b id="sav-interest"></b></div>
      </div>

      <div class="card">
        <h2>Emergency fund target</h2>
        <p><small>Most households aim for three to six months of essentials in an easy-access account.</small></p>
        <div class="field"><label>Essentials per month ($)</label>
          <input type="number" id="emg-monthly" min="0" step="50" value="${Math.round(essentials * 0.75)}"></div>
        <div class="field"><label>Months of cover: <span class="range-val" id="emg-months-val"></span></label>
          <input type="range" id="emg-months" min="1" max="12" step="1" value="4"></div>
        <p class="stat-label">Target fund</p>
        <p class="calc-out" id="emg-out"></p>
        <div class="kv"><span>Rainy-day savings now</span><b id="emg-now"></b></div>
        <div class="kv"><span>Still to build</span><b id="emg-left"></b></div>
      </div>

      <div class="card">
        <h2>50 / 30 / 20 splitter</h2>
        <p><small>Split any take-home pay into needs, wants and savings.</small></p>
        <div class="field"><label>Monthly take-home pay ($)</label>
          <input type="number" id="split-pay" min="0" step="50" value="${state.monthlyIncome}"></div>
        <div class="split-5030" id="split-bar" role="img" aria-label="50 30 20 split">
          <span style="background:var(--teal);width:50%">Needs 50%</span>
          <span style="background:var(--amber);width:30%">Wants 30%</span>
          <span style="background:var(--teal-deep);width:20%">Save 20%</span>
        </div>
        <div class="kv"><span>Needs — rent, food, bills</span><b id="split-needs"></b></div>
        <div class="kv"><span>Wants — eating out, fun</span><b id="split-wants"></b></div>
        <div class="kv"><span>Savings & extra debt payments</span><b id="split-save"></b></div>
        <p class="mt"><small>Compare with your real split on the <a href="#/planner">budget planner</a>.</small></p>
      </div>
    </div>

    <div class="callout mt">
      <b>Honest maths:</b> these tools assume fixed rates and payments made on time, and they ignore fees and tax.
      They are for planning at the kitchen table, not financial advice.
    </div>`;

  const $ = (id) => root.querySelector('#' + id);

  function updateLoan() {
    const amt = Number($('loan-amt').value), rate = Number($('loan-rate').value), yrs = Number($('loan-years').value);
    $('loan-amt-val').textContent = money(amt);
    $('loan-rate-val').textContent = rate.toFixed(2) + '%';
    $('loan-years-val').textContent = yrs + (yrs === 1 ? ' year' : ' years');
    const r = loanPayment(amt, rate, yrs);
    $('loan-out').textContent = money(r.monthly, true) + ' / month';
    $('loan-total').textContent = money(r.total);
    $('loan-interest').textContent = money(r.totalInterest);
  }
  function updateSavings() {
    const amt = Number($('sav-amt').value), rate = Number($('sav-rate').value), yrs = Number($('sav-years').value);
    $('sav-amt-val').textContent = money(amt);
    $('sav-rate-val').textContent = rate.toFixed(2) + '%';
    $('sav-years-val').textContent = yrs + (yrs === 1 ? ' year' : ' years');
    const r = savingsGrowth(amt, rate, yrs);
    $('sav-out').textContent = money(r.balance);
    $('sav-paid').textContent = money(r.paidIn);
    $('sav-interest').textContent = money(r.interest);
  }
  function updateEmergency() {
    const monthly = Number($('emg-monthly').value) || 0;
    const months = Number($('emg-months').value);
    $('emg-months-val').textContent = months + (months === 1 ? ' month' : ' months');
    const target = monthly * months;
    $('emg-out').textContent = money(target);
    const now = state.accounts.find((a) => a.id === 'savings');
    const savedNow = now ? now.opening + state.transactions.filter((t) => t.category === 'savings').reduce((s, t) => s - t.amount, 0) : 0;
    $('emg-now').textContent = money(savedNow);
    $('emg-left').textContent = money(Math.max(0, target - savedNow));
  }
  function updateSplit() {
    const pay = Number($('split-pay').value) || 0;
    $('split-needs').textContent = money(pay * 0.5);
    $('split-wants').textContent = money(pay * 0.3);
    $('split-save').textContent = money(pay * 0.2);
  }

  for (const id of ['loan-amt', 'loan-rate', 'loan-years']) $(id).addEventListener('input', updateLoan);
  for (const id of ['sav-amt', 'sav-rate', 'sav-years']) $(id).addEventListener('input', updateSavings);
  for (const id of ['emg-monthly', 'emg-months']) $(id).addEventListener('input', updateEmergency);
  $('split-pay').addEventListener('input', updateSplit);

  updateLoan(); updateSavings(); updateEmergency(); updateSplit();
}
