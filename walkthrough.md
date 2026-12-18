# FinTrack Walkthrough

## What was built
- MERN Express/Mongoose API with cookie JWT authentication
- React/Vite responsive application with Editorial Ledger styling
- Transaction, category, budget, goal, recurring-rule, analytics, and insights workflows
- Deterministic demo seed data and user-scoped data
- CSV export and server-side import preview/commit endpoints
- Mobile navigation, loading/empty/error states, dialogs, and forms

## Run
```bash
npm run install:all
npm run seed
npm run dev
```

- Client: `http://localhost:5173`
- API: `http://localhost:5001`
- Demo login: `demo@fintrack.app` / `Demo1234!`

## Verification performed
- `npm run build` — passed
- `npm run lint` — passed
- `npm run test` — passed, 3 tests
- MongoDB seed — passed
- API health — passed
- Demo login and `/api/auth/me` — passed
- Authenticated analytics and budgets — passed
- Client development server — passed
- Browser login/session navigation — passed
- Dashboard, transaction ledger, and budget views — passed visually
- Browser transaction create and delete smoke flow — passed
- FinTrack Intelligence evidence card — passed
- Insights money summary formatting — passed
- Analytics, goals, recurring, categories, and settings routes — passed
- Minor-unit payload double-conversion fixes verified for budgets, goals, and recurring rules
- 390×844 mobile dashboard — passed visually with responsive navigation and KPI layout
- CSV import dialog and sample template — passed; preview/commit remain server-backed
- Recurring rule controls — passed
- Sign-out — passed; redirected to login and cleared the session
- Unit and integration test suite — 4 tests passed
- Cross-user transaction ownership — passed
- CSV preview and duplicate commit behavior — passed
- Recurring run-now behavior — passed
- Unsafe cross-origin state-changing requests — passed as blocked
- Final refresh persistence — passed
- 360×800 and 390×844 overflow checks — passed
- Protected-route logout redirect — passed
- Demo reset argument forwarding — passed
- Demo account reset baseline — passed
- Remaining primary routes are implemented and linked

## Notes
- macOS reserves local port 5000 by default, so FinTrack API uses 5001.
- The browser UI was not automated with screenshots in this run.
- MongoDB must run locally or `MONGO_URI` must point to Atlas.

## Product redesign follow-up (2026-12-18)

- Added the persistent Quick Add drawer/modal with timezone-aware today, recent category and description suggestions, repeat templates, user-scoped last payment method, duplicate warning, save-and-add-another, and server-backed undo.
- Reworked the dashboard around selectable periods, quick actions, category drill-down, recent activity, current-month budget monitoring, and transaction-derived financial labels.
- Added a URL-backed analytics date selector with custom ranges, inclusive end dates, overview metrics, explicit previous-period dates, zero-filled daily/weekly/monthly charts, complete daily calendars, and category/date drill-down links.
- Reworked transactions with debounced server search, date/type/category/payment/amount/tag filters, removable filter chips, safe sorting, all-result summaries, pagination, visible-row bulk delete, and CSV column mapping/preview/duplicate marking/import totals.
- Added budget editing, missing-only prior-month copy, remaining amounts, pace projections, goal editing/archive/restore and contribution correction/history, and recurring editing/skip controls. Recurring actions are clearly described as manual ledger entries, not payment automation.
- Added the Ctrl/Cmd+K command palette and split route pages into lazy-loaded client chunks.
- Extended the API for inclusive analytics ranges, date validation, zero-filled time series/calendar dates, transaction category search and aggregate summaries, budget copy, contribution correction, recurring skip/edit, and CSV duplicate/import totals. Existing per-user scoping and origin checks remain in place; the local origin check now matches the CORS allowlist.
- Expanded integration coverage for 17-day zero-filled ranges, inclusive date boundaries, category search totals, import duplicate marking, safe budget copying, contribution correction, and recurring skip.

Validation for this follow-up: `npm run build`, `npm run lint`, direct server syntax checks, and `npm run test` passed. The integration suite required access to local MongoDB at `localhost:27017` and used its dedicated `fintrack_test` database. Browser-based visual and keyboard testing was not available in this run. The Vite output is split into route chunks; the Recharts chart chunk remains approximately 396 kB minified.
