// seed.js — the demo household: accounts, six months of transactions, budgets,
// goals and bills, generated with a fixed-seed PRNG so the figures are stable.

import { isoOf } from './format.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROCERS = ['Market Basket', 'Green Grocer', 'Costco run', 'Farmers market', 'Corner deli'];
const DINING = ['Pizza night', 'Sushi with friends', 'Burger joint', 'Coffee & cake', 'Taco truck'];
const FUN = ['Cinema tickets', 'Bookshop', 'Garden centre', 'Board game night', 'Concert tickets'];
const TRANSPORT = ['Fuel', 'Bus passes', 'Car service', 'Parking', 'Train tickets'];
const KIDS = ['School supplies', 'Swimming lessons', 'Kids shoes', 'School trip fee'];
const HEALTH = ['Pharmacy', 'Dentist check-up', 'Physio session', 'Vitamins'];

export function buildSeed() {
  const rnd = mulberry32(20261128);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const between = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;

  const today = new Date();
  const tx = [];
  let seq = 0;
  const add = (date, desc, category, amount, account = 'checking') => {
    tx.push({ id: 't' + (++seq), date: isoOf(date), desc, category, account, amount });
  };

  // Six months of household life, oldest first.
  for (let back = 5; back >= 0; back--) {
    const base = new Date(today.getFullYear(), today.getMonth() - back, 1);
    const y = base.getFullYear(), m = base.getMonth();
    const day = (d) => new Date(y, m, Math.min(d, 28));
    const isCurrent = back === 0;
    const lastDay = isCurrent ? today.getDate() : 28;
    const on = (d) => d <= lastDay;

    // Paychecks: two a month.
    if (on(1)) add(day(1), 'Paycheck — Northwind Studio', 'income', 2980);
    if (on(15)) add(day(15), 'Paycheck — Northwind Studio', 'income', 2980);
    if (back === 3 && on(20)) add(day(20), 'Freelance design invoice', 'income', 640);

    // Fixed housing + utilities.
    if (on(2)) add(day(2), 'Rent — Maple Street flat', 'housing', -1650);
    if (on(6)) add(day(6), 'Electricity bill', 'utilities', -between(82, 128));
    if (on(9)) add(day(9), 'Water & waste', 'utilities', -between(38, 54));
    if (on(12)) add(day(12), 'Broadband', 'utilities', -59);
    if (on(18)) add(day(18), 'Mobile phones (2 lines)', 'utilities', -74);

    // Groceries weekly.
    for (const d of [3, 10, 17, 24]) {
      if (on(d)) add(day(d), pick(GROCERS), 'groceries', -between(86, 172));
    }
    // Dining + fun, a few times a month.
    for (const d of [5, 13, 21]) {
      if (on(d)) add(day(d), pick(DINING), 'dining', -between(18, 64));
    }
    for (const d of [8, 22]) {
      if (on(d)) add(day(d), pick(FUN), 'fun', -between(12, 58));
    }
    // Transport.
    if (on(4)) add(day(4), pick(TRANSPORT), 'transport', -between(34, 96));
    if (on(19)) add(day(19), pick(TRANSPORT), 'transport', -between(28, 88));
    // Kids + health.
    if (on(7)) add(day(7), pick(KIDS), 'kids', -between(22, 74));
    if (on(16)) add(day(16), pick(HEALTH), 'health', -between(14, 92));
    // Subscriptions.
    if (on(11)) add(day(11), 'Music streaming', 'subs', -11.99);
    if (on(14)) add(day(14), 'Cloud storage', 'subs', -2.99);
    if (on(23)) add(day(23), 'News subscription', 'subs', -9.5);
    // Savings transfer on payday.
    if (on(16)) add(day(16), 'Transfer to savings', 'savings', -450, 'savings');
    // A couple of one-offs for texture.
    if (back === 4 && on(25)) add(day(25), 'Washing machine repair', 'housing', -185);
    if (back === 2 && on(26)) add(day(26), 'Birthday gifts', 'fun', -96);
    if (back === 1 && on(27)) add(day(27), 'Car insurance (6 mo)', 'transport', -412);
  }

  tx.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  return {
    version: 1,
    household: 'The Hartley household',
    monthlyIncome: 5960,
    accounts: [
      { id: 'checking', name: 'Everyday checking', opening: 2140 },
      { id: 'savings', name: 'Rainy-day savings', opening: 3850 },
      { id: 'cash', name: 'Cash wallet', opening: 120 },
    ],
    budgets: {
      housing: 1650, groceries: 620, utilities: 320, transport: 260,
      health: 120, kids: 150, dining: 180, fun: 140, subs: 40,
      savings: 450, other: 100,
    },
    transactions: tx,
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 9000, saved: 5650, targetDate: '2027-06-30', note: 'Three months of essentials' },
      { id: 'g2', name: 'Summer road trip', target: 2400, saved: 1380, targetDate: '2027-07-15', note: 'Fuel, cabins and ice cream' },
      { id: 'g3', name: 'New sofa', target: 1100, saved: 1100, targetDate: '2026-10-01', note: 'Reached — time to shop' },
      { id: 'g4', name: 'Kids college starter', target: 5000, saved: 720, targetDate: '2028-09-01', note: 'Small steps, every month' },
    ],
    bills: [
      { id: 'b1', name: 'Rent', amount: 1650, dueDay: 2, category: 'housing', paidMonths: [] },
      { id: 'b2', name: 'Electricity', amount: 104, dueDay: 6, category: 'utilities', paidMonths: [] },
      { id: 'b3', name: 'Water & waste', amount: 46, dueDay: 9, category: 'utilities', paidMonths: [] },
      { id: 'b4', name: 'Broadband', amount: 59, dueDay: 12, category: 'utilities', paidMonths: [] },
      { id: 'b5', name: 'Mobile phones', amount: 74, dueDay: 18, category: 'utilities', paidMonths: [] },
      { id: 'b6', name: 'Car insurance', amount: 68, dueDay: 21, category: 'transport', paidMonths: [] },
      { id: 'b7', name: 'Music streaming', amount: 11.99, dueDay: 11, category: 'subs', paidMonths: [] },
      { id: 'b8', name: 'Gym membership', amount: 39, dueDay: 25, category: 'health', paidMonths: [] },
    ],
  };
}
