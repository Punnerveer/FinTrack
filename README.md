# FinTrack

FinTrack is a local-first MERN personal-finance ledger with transactions, budgets, goals, recurring rules, analytics, CSV export/import, and deterministic FinTrack Intelligence insights.

## Requirements
- Node.js 20+
- MongoDB running locally, or a reachable MongoDB Atlas `MONGO_URI`

## Setup
```bash
npm install
npm run install:all
cp .env.example server/.env
npm run seed
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5001`.

MongoDB must already be running locally. This project does not provision MongoDB automatically. To use Atlas, set `MONGO_URI` in `server/.env`.

## Demo user
These credentials are for local development only:
- Email: `demo@fintrack.app`
- Password: `Demo1234!`

## Commands
- `npm run install:all` — install client and server dependencies
- `npm run dev` — start Vite and the API
- `npm run seed` — idempotently seed demo data
- `npm run build` — build the client and check server syntax
- `npm run test` — run server tests
- `npm run lint` — run client lint

Use `npm run seed -- --reset-demo` from the root to remove and recreate only data belonging to the demo account.

## Architecture
- `client/`: React 19, Vite, Recharts
- `server/`: Express 5, Mongoose, HttpOnly cookie JWT authentication
- Currency values are stored as integer minor units
- Transaction dates are ISO `YYYY-MM-DD` date-only strings
- Protected API routes enforce user ownership

## API groups
`/api/auth`, `/api/transactions`, `/api/categories`, `/api/budgets`, `/api/goals`, `/api/recurring`, `/api/analytics`, `/api/insights`, `/api/health`

## Security
Sessions use a 7-day HttpOnly cookie. Production cookies require HTTPS and `NODE_ENV=production`. CORS is restricted to `CLIENT_URL`. Passwords use bcrypt. Financial records are scoped by authenticated `userId`.

## Everyday workflows
- A persistent Add transaction action opens Quick Add from any signed-in page. It supports recent categories and descriptions, repeat-as-template, user-scoped payment defaults, duplicate warnings, save-and-add-another, and undo.
- The dashboard and analytics share date-only ranges. Analytics supports rolling presets and custom dates, inclusive end dates, period comparisons, daily/weekly/monthly charts with zero-activity periods, and category/date drill-downs.
- The transaction ledger filters on the server by date, amount, type, category, payment method, tag, and search text. Its totals cover all matching records, not only the visible page.
- Budgets can be edited, projected at the current month’s pace, and copied from the previous month without replacing destination budgets. Savings goals include contribution history and corrections. Recurring ledger rules can be edited, skipped, paused, resumed, or run manually.
- Press Ctrl/Cmd+K to open the command palette. CSV import includes column mapping, preview, duplicate marking, and an import result summary.

Analytics `from` and `to` parameters are inclusive date-only values. The endpoint validates ranges up to 10 years. The dashboard’s budget panel always refers to the current calendar month, regardless of its selected overview range.

## Known limitations
- CSV column mapping supports one source column per field; bank-specific debit/credit transformations and drag-and-drop are not included.
- Multi-currency conversion is intentionally unsupported. The base currency locks after the first record.
- Recurring rules are manual ledger operations. There is no background scheduler or payment integration.
- The command palette and responsive styles are implemented, but a maintained browser automation suite and device-by-device visual QA are not included.
- FinTrack Intelligence remains deterministic and has the existing budget, category-change, recurring, and data-coverage insight rules; unusual-spend detection and goal-pace insights are not implemented.
- Bulk selection supports deletion of visible transactions; selecting/exporting across multiple pages and bulk category/tag edits are not included.
