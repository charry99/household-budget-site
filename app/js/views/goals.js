// views/goals.js — savings goals with progress, pace-to-target maths,
// contributions and a form for new goals.

import { getState, addGoal, contributeGoal, deleteGoal, goalPace } from '../store.js';
import { money, fullDate, pct } from '../format.js';
import { progressBar } from '../charts.js';
import { esc, openModal, field, textInput, numberInput, dateInput, toast, confirmDanger, statCard } from '../ui.js';

export function renderGoals(root) {
  const state = getState();
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const reached = state.goals.filter((g) => g.saved >= g.target).length;

  const cards = state.goals.map((g) => {
    const pace = goalPace(g);
    const ratio = g.target > 0 ? g.saved / g.target : 0;
    return `<div class="card goal-card">
      <div class="goal-top"><h3 style="margin:0">${esc(g.name)}</h3>
        ${pace.done ? '<span class="tag paid">Reached</span>' : ''}</div>
      <p class="goal-figs">${money(g.saved)} of ${money(g.target)} · ${pct(g.saved, g.target)}</p>
      ${progressBar(ratio, pace.done ? 'green' : 'amber')}
      <div class="goal-meta"><span>${esc(g.note || '')}</span><span>by ${esc(fullDate(g.targetDate))}</span></div>
      ${pace.done
        ? '<p class="stat-sub">Goal reached — nicely done. Time to enjoy it or set the next one.</p>'
        : `<p class="stat-sub">${money(pace.remaining)} to go · about <b>${money(pace.perMonth)}/month</b> for ${pace.monthsLeft} months</p>`}
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        ${pace.done ? '' : `<button class="btn btn-small" data-contrib="${g.id}" type="button">Add money</button>`}
        <button class="btn btn-soft btn-small" data-del-goal="${g.id}" type="button">Remove</button>
      </div>
    </div>`;
  }).join('');

  root.innerHTML = `
    <div class="page-head">
      <h1>Savings goals</h1>
      <p>Named pots of money, each with a date to aim at.</p>
      <span class="spacer"></span>
      <button class="btn" id="add-goal" type="button">+ New goal</button>
    </div>

    <div class="grid grid-3">
      ${statCard('Saved across goals', money(totalSaved), `of ${money(totalTarget)} in targets`)}
      ${statCard('Overall progress', pct(totalSaved, totalTarget), `${state.goals.length} goals on the shelf`)}
      ${statCard('Goals reached', String(reached), reached ? 'Finished pots, ready to enjoy' : 'The first finish line is ahead')}
    </div>

    <div class="grid grid-2 mt">${cards || '<p class="empty-note">No goals yet — add your first one.</p>'}</div>

    <div class="callout mt">
      <b>How the pace works:</b> “about $X/month” divides what is left by the months until the target date.
      It assumes you add the same amount each month and earn no interest — a floor to aim at, not a forecast.
    </div>`;

  root.querySelector('#add-goal').addEventListener('click', () => {
    const body = `
      ${field('Goal name', textInput('name', '', 'required placeholder="e.g. New bike for Sam"'))}
      <div class="form-row">
        ${field('Target amount ($)', numberInput('target', '', 'required placeholder="1000"'))}
        ${field('Target date', dateInput('targetDate', ''))}
      </div>
      ${field('Note (optional)', textInput('note', '', 'placeholder="What is it for?"'))}`;
    openModal('New savings goal', body, (data) => {
      const target = Number(data.target);
      if (!data.name.trim() || !Number.isFinite(target) || target <= 0 || !data.targetDate) {
        toast('A goal needs a name, a target above zero and a date');
        return false;
      }
      addGoal({ name: data.name.trim(), target, targetDate: data.targetDate, note: data.note.trim() });
      toast('Goal added');
      renderGoals(root);
    }, 'Add goal');
  });

  root.querySelectorAll('[data-contrib]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === btn.getAttribute('data-contrib'));
      const body = field('Amount to add ($)', numberInput('amount', '50', 'required'));
      openModal('Add to “' + g.name + '”', body, (data) => {
        const amount = Number(data.amount);
        if (!Number.isFinite(amount) || amount <= 0) { toast('Enter an amount above zero'); return false; }
        contributeGoal(g.id, amount);
        toast(money(amount) + ' added to ' + g.name);
        renderGoals(root);
      }, 'Add');
    });
  });

  root.querySelectorAll('[data-del-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === btn.getAttribute('data-del-goal'));
      confirmDanger('Remove goal', `Take “${g.name}” off the shelf? Its saved figure goes with it.`, () => {
        deleteGoal(g.id);
        toast('Goal removed');
        renderGoals(root);
      });
    });
  });
}
