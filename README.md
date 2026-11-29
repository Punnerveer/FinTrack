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

## Known limitations
- CSV import preview/commit and transaction export are implemented; a dedicated in-app import mapper is not included.
- Multi-currency conversion is intentionally unsupported. The base currency locks after the first record.
- Recurring rules support manual generation and scheduled run-now behavior; no external cron scheduler is provisioned.
