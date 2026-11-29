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
