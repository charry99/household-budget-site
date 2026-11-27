// main.js — boots HearthLedger: loads the ledger book, routes between the
// seven pages by hash, keeps the sidebar balance fresh, and wires the reset.

import { load, resetDemo, totalBalance, onChange } from './store.js';
import { money, monthLabelLong, monthKey } from './format.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPlanner } from './views/planner.js';
import { renderLedger } from './views/ledger.js';
import { renderGoals } from './views/goals.js';
import { renderBills } from './views/bills.js';
import { renderReports } from './views/reports.js';
import { renderTools } from './views/tools.js';
import { toast, confirmDanger } from './ui.js';

const ROUTES = {
  dashboard: renderDashboard,
  planner: renderPlanner,
  ledger: renderLedger,
  goals: renderGoals,
  bills: renderBills,
  reports: renderReports,
  tools: renderTools,
};

function currentRoute() {
  const hash = location.hash.replace(/^#\//, '');
  return ROUTES[hash] ? hash : 'dashboard';
}

function paintChrome() {
  document.getElementById('month-chip').textContent = monthLabelLong(monthKey(new Date()));
  document.getElementById('side-balance').textContent = money(totalBalance());
  document.getElementById('side-balance-sub').textContent = 'across all accounts';
  const route = currentRoute();
  document.querySelectorAll('#sidenav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('data-route') === route);
  });
}

function render() {
  const view = document.getElementById('view');
  ROUTES[currentRoute()](view);
  paintChrome();
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

load();
onChange(paintChrome);
window.addEventListener('hashchange', render);

document.getElementById('reset-data').addEventListener('click', () => {
  confirmDanger('Reset demo data', 'Replace everything with the original demo household? Your edits on this device will be lost.', () => {
    resetDemo();
    toast('Demo data restored');
    render();
  });
});

render();
