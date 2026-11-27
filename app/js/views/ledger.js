// views/ledger.js — every transaction, searchable and filterable, with a
// form to add new ones and a way to remove mistakes.

import { getState, addTransaction, deleteTransaction } from '../store.js';
import { money, moneySigned, fullDate, todayIso, CATEGORIES, categoryOf } from '../format.js';
import { esc, openModal, field, textInput, numberInput, dateInput, selectInput, toast, confirmDanger } from '../ui.js';

let filterCat = 'all';
let filterText = '';
let filterMonth = 'all';

export function renderLedger(root) {
  const state = getState();
  const months = [...new Set(state.transactions.map((t) => t.date.slice(0, 7)))].sort().reverse();

  const rows = state.transactions
    .filter((t) => filterCat === 'all' || t.category === filterCat)
    .filter((t) => filterMonth === 'all' || t.date.startsWith(filterMonth))
    .filter((t) => !filterText || t.desc.toLowerCase().includes(filterText))
    .slice()
    .reverse();

  const shownIncome = rows.filter((t) => t.amount >= 0).reduce((s, t) => s + t.amount, 0);
  const shownSpent = rows.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);

  root.innerHTML = `
    <div class="page-head">
      <h1>Transactions</h1>
      <p>The full ledger — every dollar in and out, newest first.</p>
      <span class="spacer"></span>
      <button class="btn" id="add-tx" type="button">+ Add transaction</button>
    </div>

    <div class="toolbar">
      <input class="searchbox grow" id="tx-search" type="search" placeholder="Search descriptions…" value="${esc(filterText)}">
      <select id="tx-cat" class="searchbox" style="min-width:170px">
        <option value="all">All categories</option>
        ${CATEGORIES.map((c) => `<option value="${c.id}"${filterCat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
      </select>
      <select id="tx-month" class="searchbox" style="min-width:150px">
        <option value="all">All months</option>
        ${months.map((m) => `<option value="${m}"${filterMonth === m ? ' selected' : ''}>${esc(m)}</option>`).join('')}
      </select>
    </div>

    <div class="card">
      <p><small>Showing ${rows.length} of ${state.transactions.length} entries · in ${money(shownIncome)} · out ${money(shownSpent)}</small></p>
      ${rows.length ? `<table>
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Account</th><th class="num">Amount</th><th></th></tr></thead>
        <tbody>${rows.map((t) => `<tr>
          <td style="white-space:nowrap">${esc(fullDate(t.date))}</td>
          <td>${esc(t.desc)}</td>
          <td><span class="tag${t.category === 'income' ? ' income' : ''}">${esc(categoryOf(t.category).name)}</span></td>
          <td>${esc(state.accounts.find((a) => a.id === t.account)?.name || t.account)}</td>
          <td class="num ${t.amount >= 0 ? 'up' : ''}">${moneySigned(t.amount)}</td>
          <td><button class="btn btn-soft btn-small" data-del="${t.id}" type="button" title="Delete">✕</button></td>
        </tr>`).join('')}</tbody></table>`
      : '<p class="empty-note">Nothing matches those filters. Try clearing the search.</p>'}
    </div>`;

  root.querySelector('#tx-search').addEventListener('input', (e) => {
    filterText = e.target.value.toLowerCase();
    renderLedger(root);
    const s = root.querySelector('#tx-search');
    s.focus(); s.setSelectionRange(s.value.length, s.value.length);
  });
  root.querySelector('#tx-cat').addEventListener('change', (e) => { filterCat = e.target.value; renderLedger(root); });
  root.querySelector('#tx-month').addEventListener('change', (e) => { filterMonth = e.target.value; renderLedger(root); });

  root.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tx = state.transactions.find((t) => t.id === btn.getAttribute('data-del'));
      confirmDanger('Delete transaction', `Remove “${tx.desc}” (${moneySigned(tx.amount)}) from the ledger?`, () => {
        deleteTransaction(tx.id);
        toast('Transaction removed');
        renderLedger(root);
      });
    });
  });

  root.querySelector('#add-tx').addEventListener('click', () => {
    const body = `
      ${field('Description', textInput('desc', '', 'required placeholder="e.g. Weekly groceries"'))}
      <div class="form-row">
        ${field('Amount ($)', numberInput('amount', '', 'required placeholder="0.00"'))}
        ${field('Type', selectInput('kind', [
          { value: 'expense', label: 'Money out (expense)' },
          { value: 'income', label: 'Money in (income)' },
        ]))}
      </div>
      <div class="form-row">
        ${field('Category', selectInput('category', CATEGORIES.map((c) => ({ value: c.id, label: c.name })), 'groceries'))}
        ${field('Account', selectInput('account', state.accounts.map((a) => ({ value: a.id, label: a.name }))))}
      </div>
      ${field('Date', dateInput('date', todayIso()))}`;
    openModal('Add transaction', body, (data) => {
      const amount = Number(data.amount);
      if (!data.desc.trim() || !Number.isFinite(amount) || amount <= 0) {
        toast('Give it a description and an amount above zero');
        return false;
      }
      addTransaction({
        desc: data.desc.trim(),
        category: data.kind === 'income' ? 'income' : data.category,
        account: data.account,
        date: data.date,
        amount: data.kind === 'income' ? amount : -amount,
      });
      toast('Added to the ledger');
      renderLedger(root);
    }, 'Add');
  });
}
