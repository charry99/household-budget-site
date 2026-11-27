# HearthLedger — Household Budget

![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)
![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/charry99/household-budget-site/rank.svg)
![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/charry99/household-budget-site/reward.svg)

HearthLedger is a household budget site that runs entirely in the browser from
its own static files — no build step, no network requests, no accounts. It is
an entry in the make.fun bounty
[Best household budget site](https://make.fun/c/best-household-budget-site-20261126-1457).

## What it does

- **Dashboard** — the month at a glance: balances, income vs spending over six
  months, where the money went, bills coming due, goal progress.
- **Budget planner** — a monthly envelope per category with live progress
  bars, left-to-assign tracking and a 50/30/20 balance view.
- **Transactions** — a searchable, filterable ledger; add and delete entries.
- **Savings goals** — named pots with targets, dates and a monthly pace.
- **Bills calendar** — every regular bill on its due day, ticked off as paid.
- **Reports** — spending and leftover trends, category shares, biggest
  expenses, month-by-month table.
- **Calculators** — loan payments, savings growth, emergency-fund target and
  a 50/30/20 splitter.

Everything is stored in the browser's localStorage on the visitor's own
device. A demo household is seeded on first open so every page starts with
real figures; "Reset demo data" restores it.

## Layout

- `app/` — the site: `index.html`, `style.css`, and single-purpose ES modules
  under `app/js/` (store, seed, format, charts, ui, and one file per view).
- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's
  `vendor/makefun-frontend.ts`.
- `screenshots/` — renders of the running site (desktop and phone).

## Run it

Serve `app/` with any static file server and open `index.html`, or simply
open the file in a browser. To produce the hand-in output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
