// views/bills.js — the bills calendar: what leaves the account, on which day,
// ticked off as it is paid.

import { getState, addBill, toggleBillPaid, deleteBill, billsDueInMonth, currentMonthKey } from '../store.js';
import { money, monthLabelLong, addMonthsKey, CATEGORIES, categoryOf, expenseCategories } from '../format.js';
import { esc, openModal, field, textInput, numberInput, selectInput, toast, confirmDanger, statCard } from '../ui.js';

let viewKey = null;

export function renderBills(root) {
  const state = getState();
  if (!viewKey) viewKey = currentMonthKey();
  const [y, m] = viewKey.split('-').map(Number);
  const bills = billsDueInMonth(viewKey);
  const total = bills.reduce((s, b) => s + b.amount, 0);
  const paidTotal = bills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);

  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(y, m, 0).getDate();
  const today = new Date();
  const isThisMonth = viewKey === currentMonthKey();

  let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < firstDow; i++) cells += '<div class="day empty"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dayBills = bills.filter((b) => b.dueDay === d);
    cells += `<div class="day${isThisMonth && d === today.getDate() ? ' today' : ''}">
      <span class="dnum">${d}</span>
      ${dayBills.map((b) => `<span class="bill-chip${b.paid ? ' paid' : ''}" title="${esc(b.name)} ${money(b.amount)}">${esc(b.name)}</span>`).join('')}
    </div>`;
  }

  const listRows = bills.map((b) => `
    <li><span class="dot" style="background:${categoryOf(b.category).color}"></span>
      <span class="grow"><span class="title">${esc(b.name)}</span><br>
      <span class="sub">Due on the ${b.dueDay}${b.dueDay === 1 ? 'st' : b.dueDay === 2 ? 'nd' : b.dueDay === 3 ? 'rd' : 'th'} · ${esc(categoryOf(b.category).name)}</span></span>
      ${b.paid ? '<span class="tag paid">Paid</span>' : `<b>${money(b.amount)}</b>`}
      <button class="btn btn-soft btn-small" data-toggle="${b.id}" type="button">${b.paid ? 'Undo' : 'Mark paid'}</button>
      <button class="btn btn-soft btn-small" data-del-bill="${b.id}" type="button" title="Delete">✕</button>
    </li>`).join('');

  root.innerHTML = `
    <div class="page-head">
      <h1>Bills calendar</h1>
      <p>${esc(monthLabelLong(viewKey))} — no bill sneaks up on this house.</p>
      <span class="spacer"></span>
      <button class="btn btn-soft btn-small" id="prev-month" type="button">← Prev</button>
      <button class="btn btn-soft btn-small" id="next-month" type="button">Next →</button>
      <button class="btn" id="add-bill" type="button">+ Add bill</button>
    </div>

    <div class="grid grid-3">
      ${statCard('Bills this month', money(total), `${bills.length} regular bills`)}
      ${statCard('Already paid', money(paidTotal), `${bills.filter((b) => b.paid).length} of ${bills.length} ticked off`)}
      ${statCard('Still to go out', money(total - paidTotal), total - paidTotal > 0 ? 'Keep this much aside' : 'All clear for the month')}
    </div>

    <div class="card mt"><div class="cal">${cells}</div></div>

    <div class="card mt">
      <h2>Every bill, by due day</h2>
      ${bills.length ? `<ul class="list">${listRows}</ul>` : '<p class="empty-note">No bills on the calendar yet.</p>'}
    </div>`;

  root.querySelector('#prev-month').addEventListener('click', () => { viewKey = addMonthsKey(viewKey, -1); renderBills(root); });
  root.querySelector('#next-month').addEventListener('click', () => { viewKey = addMonthsKey(viewKey, 1); renderBills(root); });

  root.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleBillPaid(btn.getAttribute('data-toggle'), viewKey);
      renderBills(root);
    });
  });
  root.querySelectorAll('[data-del-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = state.bills.find((x) => x.id === btn.getAttribute('data-del-bill'));
      confirmDanger('Delete bill', `Remove “${b.name}” from the calendar for every month?`, () => {
        deleteBill(b.id);
        toast('Bill removed');
        renderBills(root);
      });
    });
  });

  root.querySelector('#add-bill').addEventListener('click', () => {
    const body = `
      ${field('Bill name', textInput('name', '', 'required placeholder="e.g. Home insurance"'))}
      <div class="form-row">
        ${field('Amount ($)', numberInput('amount', '', 'required placeholder="0.00"'))}
        ${field('Due day of month', `<input name="dueDay" type="number" min="1" max="31" value="1" required>`)}
      </div>
      ${field('Category', selectInput('category', expenseCategories().map((c) => ({ value: c.id, label: c.name })), 'utilities'))}`;
    openModal('Add a monthly bill', body, (data) => {
      const amount = Number(data.amount);
      const dueDay = Number(data.dueDay);
      if (!data.name.trim() || !Number.isFinite(amount) || amount <= 0 || !(dueDay >= 1 && dueDay <= 31)) {
        toast('A bill needs a name, an amount and a due day 1–31');
        return false;
      }
      addBill({ name: data.name.trim(), amount, dueDay, category: data.category });
      toast('Bill added to the calendar');
      renderBills(root);
    }, 'Add bill');
  });
}
