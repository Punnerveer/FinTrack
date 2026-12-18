# FinTrack Project Context

This document is a detailed technical and product reference for the FinTrack workspace. It describes the implementation currently present in this project, how to run it, its data model and API, the user-facing workflows, security characteristics, and known limitations. It is intended to help a developer or AI agent continue work without needing to rediscover the project from scratch.

## 1. Product summary

FinTrack is a personal-finance ledger and planning application. It helps a person record income and expenses, organize transactions, plan category budgets, track savings goals, manage recurring transaction rules, inspect historical activity, and view deterministic financial observations based on their own recorded information.

Product positioning:

- Personal finance tracking through manual user-entered records.
- Financial figures and metrics are derived from the app's own database records.
- Insights are deterministic, rules-based summaries, not generative AI.
- No bank connection, payment processing, investment advice, tax advice, or account aggregation is implemented.
- The default presentation is designed around the “Editorial Ledger” visual style: warm paper backgrounds, restrained forest-green accents, serif display headings, hairline dividers, and legible ledger rows.

The app's stated product promise is: “Know where your money goes. Understand what changes. Make your next decision with clarity.”

## 2. Current application state and useful URLs

When started in local development:

- React/Vite client: `http://localhost:5173`
- Express API: `http://localhost:5001`
- MongoDB URI default: `mongodb://localhost:27017/fintrack`
- Demo email: `demo@fintrack.app`
- Demo password: `Demo1234!`

The demo credentials are for local development only. Do not use the development JWT secret or demo account credentials as production secrets or credentials.

## 3. Technology stack

### Client

- React 19
- React DOM
- Vite
- React Router DOM
- Recharts for data visualizations
- Lucide React for interface icons
- Plain CSS for layout, responsiveness, and design tokens
- ESLint 9 with a flat config

Primary client entry points:

- `client/index.html`
- `client/src/main.jsx` — auth provider, router, shared shell, dashboard, transactions, analytics, insights, budgets, goals, reusable UI helpers
- `client/src/pages-extra.jsx` — recurring rules, categories, settings
- `client/src/styles.css` — design tokens, component styling, responsive rules
- `client/vite.config.js`
- `client/eslint.config.js`

The client uses a small fetch wrapper with `credentials: "include"` so same-site session cookies are sent to the API. The API origin is currently set to `http://localhost:5001` in the client source.

### Server

- Node.js ES modules
- Express 5
- Mongoose 8
- MongoDB
- bcryptjs for password hashing
- jsonwebtoken for signed session tokens
- cookie-parser
- cors
- helmet
- Papa Parse for CSV parsing
- Node's built-in test runner

Primary server files:

- `server/src/index.js` — connects to MongoDB, creates the Express app, starts the HTTP listener
- `server/src/app.js` — API routes and route-level service logic
- `server/src/models.js` — Mongoose models and indexes
- `server/src/middleware.js` — cookie authentication and origin restriction
- `server/src/config.js` — environment configuration
- `server/src/utils.js` — currency minor-unit helpers, date validation, token helpers, cookie options, fingerprints, error response helper
- `server/src/seed.js` — development demo account and seed data

### Database

FinTrack uses MongoDB. Mongoose defines models and document relationships. By default, the server connects to the `fintrack` database on localhost. A reachable MongoDB Atlas URI can be used through `MONGO_URI`.

MongoDB must be running independently; the project does not start or provision a MongoDB service.

## 4. Repository layout

```text
Fin-Tracker/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   └── src/
│       ├── main.jsx
│       ├── pages-extra.jsx
│       └── styles.css
├── server/
│   ├── .env
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── config.js
│   │   ├── index.js
│   │   ├── middleware.js
│   │   ├── models.js
│   │   ├── seed.js
│   │   └── utils.js
│   └── test/
│       ├── integration.test.js
│       └── utils.test.js
├── .env.example
├── package.json
├── README.md
├── implementation_plan.md
├── task_checklist.md
├── walkthrough.md
└── context.md
```

`server/.env` is local environment configuration and contains a development-only JWT signing value. It is not a production secret and should not be copied into public documentation or committed to a shared repository. `.env.example` contains safe setup placeholders.

## 5. Installation and development

### Prerequisites

- Node.js 20 or newer is documented as the minimum.
- npm.
- MongoDB running on the configured URI, or an Atlas URI.

### Setup

```bash
npm install
npm run install:all
cp .env.example server/.env
npm run seed
npm run dev
```

If `server/.env` already exists, preserve it rather than overwriting it with the example. Set `MONGO_URI` to the intended database before starting the API.

### Root scripts

Defined in the root `package.json`:

- `npm run install:all` — installs server and client dependencies.
- `npm run dev` — starts the API and Vite client together using `concurrently`.
- `npm run build` — builds the client and runs the server's JavaScript syntax check.
- `npm run test` — runs the server's Node test suite.
- `npm run lint` — runs ESLint against the client source.
- `npm run seed` — runs the development seed script.
- `npm run seed -- --reset-demo` — clears only the demo user's associated data and regenerates demo data. The command forwards arguments to the server seed script.

### Server scripts

- `npm run dev --prefix server` — starts `node --watch src/index.js`.
- `npm start --prefix server` — starts the API normally.
- `npm run check --prefix server` — runs `node --check src/index.js`.
- `npm test --prefix server` — runs `node --test test/*.test.js`.
- `npm run seed --prefix server` — seeds demo data.

### Client scripts

- `npm run dev --prefix client` — starts Vite on port 5173, listening on all interfaces.
- `npm run build --prefix client` — creates a production Vite build under `client/dist`.
- `npm run lint --prefix client` — lints `client/src`.

The local API port is 5001 because port 5000 was occupied by a macOS system service in the development environment. The client API URL, `server/.env`, `.env.example`, and README currently reflect port 5001.

## 6. Environment variables

The server loads `server/.env` relative to `server/src/config.js`. Relevant keys:

| Variable | Purpose | Local default / guidance |
|---|---|---|
| `NODE_ENV` | Select development versus production cookie behavior | `development` |
| `PORT` | Express listening port | `5001` in the project environment |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/fintrack` |
| `JWT_SECRET` | JWT signing secret | Use a long random secret outside local development |
| `JWT_EXPIRES_IN` | JWT expiry duration | `7d` |
| `CLIENT_URL` | Exact permitted client origin and CORS origin | `http://localhost:5173` |

Production deployment should use HTTPS, a strong externally managed `JWT_SECRET`, a production MongoDB URI, and an exact `CLIENT_URL` for the deployed client. The current cookie's `Secure` flag is enabled when `NODE_ENV=production`.

## 7. Authentication and session flow

### Registration

`POST /api/auth/register`:

- Requires a name, email-shaped address, and password with at least 10 characters.
- Hashes the password using bcrypt with 12 rounds.
- Rejects an existing email with HTTP 409.
- Creates default income and expense categories for the account.
- Issues the `fintrack_session` cookie.
- Returns a safe user object, excluding the password hash.

### Login

`POST /api/auth/login`:

- Looks up the normalized email.
- Compares the provided password to the bcrypt hash.
- Uses the same “Email or password is incorrect” message for invalid credentials.
- Issues the `fintrack_session` cookie on success.

Sign-in does not apply the 10-character registration minimum to existing passwords. The UI's registration-only minimum was corrected because it initially prevented use of the 9-character development demo password.

After successful login or registration, the client stores the safe user in auth state and navigates to `/`. The login page also redirects already authenticated users to the dashboard. This navigation behavior is necessary because setting client auth state alone did not leave the login route.

### Cookie

- Name: `fintrack_session`
- HttpOnly
- SameSite=Lax in development
- SameSite=None in production
- Path `/`
- Seven-day max age
- Secure only in production
- Payload contains the user ID (`sub`)

The client does not store a JWT in localStorage or sessionStorage. The browser sends the cookie with credentialed API requests.

### Auth routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `DELETE /api/auth/account`

Password changes verify the existing password and require a new password of at least 10 characters. Account deletion verifies the password and requires the explicit string `DELETE` as confirmation in the request. The current settings UI presents a browser confirmation and password field; current account-delete client code sends the typed confirmation value itself.

## 8. Origin and API security controls

- Helmet sets common HTTP security headers.
- CORS allows the exact configured `CLIENT_URL` and credentials.
- Unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) require an `Origin` header exactly matching `CLIENT_URL`.
- Missing or mismatched origins are rejected with HTTP 403.
- Protected routes verify the signed cookie and load the user from MongoDB.
- API queries for private data are scoped by the authenticated `userId`.
- Password hashes have `select: false` in the User schema.
- Search terms are escaped before being placed into MongoDB regex queries.
- CSV export neutralizes common spreadsheet formula prefixes.
- CSV import is bounded to 2 MiB and 1,000 data rows in the preview path.

The implementation currently has two related origin lists: CORS uses `process.env.CLIENT_URL` plus hard-coded localhost 5173/5174, while `requireOrigin` compares unsafe methods only with `process.env.CLIENT_URL` or localhost 5173. This means deployments and alternate development origins must keep the environment and middleware assumptions aligned. The cookie is `Secure` and `SameSite=None` in production, while it is non-Secure and `SameSite=Lax` in development.

Known hardening gaps to keep in mind during future work:

- `auth()` catches token/database errors together and returns a generic 401; production diagnostics may need more deliberate error reporting without exposing internals.
- Many route handlers rely on Mongoose casting and do not yet have a shared validation layer for all Mongo IDs and query values.
- `requireOrigin` is origin-based defense, not a standalone synchronizer CSRF token design; deployment topology should remain same-site and configured as documented.
- The development fallback JWT secret in `config.js` must never be relied upon in production; production startup should ideally fail fast when a secure secret is not configured.
- The current project has a limited integration test suite rather than exhaustive coverage for every data model and authorization case.

## 9. Financial representation and calculation rules

### Currency

- Stored monetary fields use integer minor units, such as paise for INR and cents for two-decimal currencies.
- The current utility helper assumes a two-decimal currency when converting with `minor.toMinor` and `minor.toMajor`.
- UI formatting uses `Intl.NumberFormat`, currently with locale `en-IN` and the selected currency.
- Default profile values: currency INR, locale `en-IN`, timezone `Asia/Kolkata`.
- Multiple currencies and exchange-rate conversion are not implemented.
- The user profile includes `hasFinancialRecords`, and profile updates reject changing the base currency after records exist.

Because the conversion helper assumes two decimal digits, do not describe the current implementation as supporting arbitrary currency exponents without first expanding the conversion logic.

### Dates

- Transaction dates and scheduling dates are stored as date-only `YYYY-MM-DD` strings.
- `dateOnly()` validates both string shape and real calendar date round-trip (including leap-date validity).
- Budget periods use a `YYYY-MM` month key and transaction date bounds.
- Date-only strings are not intended to be parsed as browser-local timestamps.

### Transaction

- Type is `income` or `expense`.
- `amountMinor` is positive; sign is derived for display.
- Transactions belong to a user and category.
- Category type must match transaction type on creation.
- Transaction fields include date, description, payment method, optional notes, tags, and optional import fingerprint.
- Income is displayed with a plus sign; expense with Unicode minus.

### Savings rate

The analytics overview calculates:

- `netCashFlow = income - expenses`
- `savingsRate = netCashFlow / income * 100` when income is positive
- `savingsRate = null` when income is zero

It is a period cashflow metric, not a bank balance.

### Budgets

- A budget is for one user, one expense category, and one month.
- A unique compound index prevents duplicate user/category/month budgets.
- Spent values are calculated from expense transactions in that category and month.
- Remaining is `budgetAmount - spent`.
- Status is `exceeded` if spent is above the budget; otherwise `warning` if utilization reaches the configured alert threshold; otherwise `normal`.

### Recurring records

- Rules support weekly, monthly, and yearly frequency.
- The `run-now` endpoint creates one occurrence associated with a deterministic hash of rule ID and scheduled date and advances `nextRunDate`.
- Transaction import fingerprints have a unique sparse index to prevent duplicate generated/imported fingerprints.
- There is no background cron service provisioned in the project.
- Month-end advancement and delayed multi-period catch-up behavior require additional focused coverage before treating this as a full production scheduler.

## 10. MongoDB models

### User

Important properties:

- `name`
- unique normalized `email`
- `passwordHash` (hidden by default in queries)
- `currency`
- `locale`
- `timezone`
- `hasFinancialRecords`
- `dismissedInsights` (string fingerprints for dismissed insight rules)
- Mongoose timestamps

### Category

Important properties:

- `userId`
- `name`
- `type` (`income` or `expense`)
- `color`
- `icon`
- `sortOrder`
- `archived`
- compound user/type/name index

Default categories are inserted during registration and through the seed process.

### Transaction

Important properties:

- `userId`
- `type`
- positive `amountMinor`
- `categoryId`
- date-only `date`
- `description`
- `paymentMethod`
- `notes`
- `tags`
- optional unique sparse `importFingerprint`
- compound user/date index

### Budget

Important properties:

- `userId`
- `categoryId`
- `monthKey`
- positive `amountMinor`
- `alertThreshold` from 50 through 100, default 80
- unique `(userId, monthKey, categoryId)` index

### Goal

Important properties:

- `userId`
- `name`
- positive `targetMinor`
- optional `targetDate`
- `color`
- `archived`
- embedded contribution array

Contribution fields are positive `amountMinor`, date-only `date`, optional `note`, and Mongoose subdocument ID.

### Recurring

Important properties:

- `userId`
- `type`
- positive `amountMinor`
- `categoryId`
- `description`
- `paymentMethod`
- `frequency`
- `startDate`
- `nextRunDate`
- optional `endDate`
- `active`
- `source` (`user` or `inferred`)

## 11. API endpoint reference

All endpoints are under `/api`. Routes marked as protected require a valid session cookie.

### Health

- `GET /api/health`
  - Returns API status and a coarse MongoDB connection state (`connected` or `disconnected`).

### Authentication and account

- `POST /api/auth/register` — create account, default categories, session cookie.
- `POST /api/auth/login` — authenticate and issue cookie.
- `POST /api/auth/logout` — clear cookie.
- `GET /api/auth/me` — protected current profile.
- `PATCH /api/auth/profile` — protected name, currency, locale, timezone update.
- `PATCH /api/auth/password` — protected password rotation after current-password verification.
- `DELETE /api/auth/account` — protected password and typed-confirmation account/data deletion.

### Categories

- `GET /api/categories` — active categories by default; `includeArchived=true` includes archived.
- `POST /api/categories` — create category.
- `PATCH /api/categories/:id` — update supported fields including name, color, icon, archived.
- `DELETE /api/categories/:id` — permanently delete only if no transaction references it; otherwise returns conflict.

### Transactions

- `GET /api/transactions` — paginated listing, optional type/category/payment/search/date/amount filters and sorting; summary aggregates the whole filtered result.
- `POST /api/transactions` — create income or expense transaction.
- `GET /api/transactions/:id` — read owned transaction.
- `PATCH /api/transactions/:id` — update owned transaction.
- `DELETE /api/transactions/:id` — delete owned transaction.
- `POST /api/transactions/bulk-delete` — delete up to 500 IDs for the current user.
- `GET /api/transactions/export` — CSV export of current filtered records.
- `POST /api/transactions/import/preview` — parse CSV and return normalized rows and errors without writing.
- `POST /api/transactions/import/commit` — revalidate selected rows, then import; reports imported/skipped/failed counts.

Fixed transaction paths such as `/export`, `/bulk-delete`, and `/import/...` are defined before the generic `/:id` handler.

### Budgets

- `GET /api/budgets?monthKey=YYYY-MM` — list budgets enriched with spent, remaining, percent, and status.
- `GET /api/budgets/summary?monthKey=YYYY-MM` — aggregate budgeted, spent, remaining, warning, and exceeded counts.
- `POST /api/budgets` — create one expense category/month budget.
- `PATCH /api/budgets/:id` — update amount or threshold.
- `DELETE /api/budgets/:id` — delete owned budget.

### Goals

- `GET /api/goals` — list goals with contribution total and progress.
- `POST /api/goals` — create a goal.
- `PATCH /api/goals/:id` — update goal details/archive state.
- `POST /api/goals/:id/contributions` — append a contribution.
- `DELETE /api/goals/:id/contributions/:contributionId` — remove a contribution.
- `DELETE /api/goals/:id` — delete a goal.

### Recurring rules

- `GET /api/recurring` — list user's recurring rules.
- `POST /api/recurring` — create rule.
- `PATCH /api/recurring/:id` — update supported rule fields.
- `POST /api/recurring/:id/pause` — pause.
- `POST /api/recurring/:id/resume` — resume.
- `POST /api/recurring/:id/run-now` — generate the next occurrence and advance schedule.
- `DELETE /api/recurring/:id` — delete rule.

### Analytics

- `GET /api/analytics/overview?from=&to=` — totals, net movement, savings rate, count, previous-period comparison.
- `GET /api/analytics/cashflow?from=&to=&granularity=day|week|month` — income, expense, net buckets for available transaction periods.
- `GET /api/analytics/by-category?type=expense|income&from=&to=` — category totals and percentages.
- `GET /api/analytics/trend?months=6|12` — monthly totals and derived savings rate for recent months.
- `GET /api/analytics/top-spending?limit=&from=&to=` — expense category ranking.
- `GET /api/analytics/calendar?year=YYYY` — daily expense totals with activity.

### Insights

- `GET /api/insights/summary?monthKey=YYYY-MM` — money brief, coverage metadata, key metrics, deterministic insights.
- `GET /api/insights/insights?from=&to=` — insight list for the month represented by the date range.
- `POST /api/insights/insights/:id/dismiss` — persist a user dismissal fingerprint.

Current insight kinds include budget-risk warnings at configured thresholds, significant category spending increases against the previous calendar month, active recurring-rule summaries, and an honest insufficient-history card when no supported observation is available.

## 12. Frontend routes and features

The authenticated application shell contains a sidebar (desktop) and an off-canvas drawer (mobile), a sign-out control, and these client routes:

### `/` — Dashboard

- Monthly income, expenses, net cash flow, savings rate.
- Six-month income and expense chart from analytics data.
- Current-month budget status list.
- “Add transaction” call to action routes into the ledger workflow.

### `/transactions` — Transactions

- Server-side list and pagination.
- Search input and type filter.
- Filter state is reflected in the URL query string for refresh/back persistence.
- Add and edit transaction modal.
- Category choices filtered by transaction type.
- Date, description, amount, payment method, and notes fields.
- Delete transaction action with confirmation.
- Desktop ledger table and mobile stacked transaction rows.
- CSV export link using current query filters.
- CSV import modal with expected column guidance, downloadable sample template, server preview, valid/invalid row display, and commit of valid rows.

Current UI implementation is narrower than the full product brief in some transaction controls: it does not yet expose every server-supported filter, transaction tags UI, bulk selection/delete UI, custom date ranges, all sort options, or comprehensive import duplicate selection controls.

### `/budgets` — Budgets

- Month selector.
- Summary strip for total budget, spend, remaining, warning/exceeded counts.
- Budget list with percent used and status labels.
- Create budget form with expense category, amount, and threshold.
- Delete action with confirmation.

The current UI does not yet provide a fully developed budget edit form, although the API has a patch endpoint.

### `/goals` — Savings goals

- Goal cards with target, saved total, percentage, and target date.
- Goal creation form.
- Contribution form including amount, date, and optional note.
- Contribution totals are derived from stored contribution records.

Additional history inspection/edit/archive/delete affordances can be built out beyond the current UI.

### `/recurring` — Recurring rules

- List active/paused rules.
- Create rule with type, description, amount, category, frequency, start date, and payment method.
- Pause/resume.
- Delete.
- “Create next” calls the run-now endpoint.

The UI is a management list rather than a complete recurring schedule editor. No automatic cron worker is configured.

### `/analytics` — Analytics

- Monthly income versus expenses trend chart.
- Expense category breakdown chart.
- Calendar activity heatmap.

The current analytics page uses a fixed date range for category data and does not yet show every analytical series promised in the original specification.

### `/insights` — FinTrack Intelligence

- Selected current month is queried.
- Money brief based on actual transaction totals.
- Data coverage note.
- Deterministic evidence-informed insight cards and relevant links.
- Persisted dismiss action for insight cards.
- Informational, non-professional-advice disclaimer.

### `/categories` — Categories

- Separate expense and income sections.
- Create category by name, type, and color.
- Archive action.
- API includes update and safe delete endpoints.

### `/settings` — Settings

- Profile and preferences for name, email (read-only), currency, locale, timezone.
- Currency changes are blocked after a financial record exists.
- Password change form.
- Account deletion form with password confirmation and explicit confirmation flow.

## 13. CSV import/export behavior

### Preview

The server preview route accepts JSON with a CSV string. Papa Parse handles header rows, quoted fields, and empty rows. The route:

- Truncates accepted content to 2 MiB.
- Processes up to 1,000 records.
- Expects columns such as `date`, `description`, `amount`, `type`, `category`, `paymentMethod`, and `notes` (some headers may be capitalized alternatives).
- Validates date, type, amount, description, and category ownership/type.
- Returns row number, normalized data, validity, and row-specific messages.
- Does not write rows.

### Commit

The commit route accepts normalized rows, rechecks category ownership and input basics, derives an import fingerprint, and reports imported/skipped/failed counts. Repeated fingerprints are skipped through a unique sparse index.

### Export

The export route operates only on the current user and current filters. CSV output uses quoted-field escaping and prefixes formula-like cells to reduce spreadsheet formula injection. The normal export omits Mongo internal fields.

## 14. Seed data

`server/src/seed.js` creates or updates the local demo account and related records:

- User Aarav Mehta, `demo@fintrack.app`.
- INR, `en-IN`, `Asia/Kolkata`.
- Income categories Salary, Freelance, Investments.
- Expense categories Housing, Groceries, Dining, Transport, Utilities, Health, Shopping, Entertainment, Education.
- A history of monthly transactions spanning seven month offsets (six complete past offsets plus the current month), with salary and freelance income and realistic expense descriptions.
- Several current-month category budgets.
- Three goals: Emergency Fund, New Laptop, Travel Fund.
- Four recurring rules: salary, rent, streaming, and fiber internet.

The seed data uses fixed formulas and dates relative to current date. It does not wipe the entire database. The explicit `--reset-demo` option removes documents belonging to the demo user and recreates their data. It should not delete non-demo users.

The demo seed currently prints the demo credentials when run locally. Avoid running seed output in production logs.

## 15. Tests and verification

Configured test command:

```bash
npm run test
```

Test files:

- `server/test/utils.test.js`
  - Converts to/from minor units.
  - Rejects zero and values rounding below one minor unit.
  - Validates date-only values, including leap day and impossible dates.
  - Validates month-key shape.
  - Confirms deterministic import fingerprinting.
- `server/test/integration.test.js`
  - Connects to `mongodb://localhost:27017/fintrack_test`.
  - Drops only the dedicated test database before/after the suite.
  - Registers two users.
  - Creates a transaction and checks minor-unit conversion.
  - Ensures one user cannot fetch another user's transaction.
  - Checks CSV export.
  - Checks CSV preview and duplicate import skipping.
  - Creates and executes a recurring rule.
  - Rejects unsafe requests without Origin.
  - Exercises logout endpoint.

Historically verified in the development workspace:

- `npm run build` succeeds.
- `npm run lint` succeeds.
- `npm run test` has passed with four test cases.
- MongoDB seed succeeded.
- API health, demo authentication, `/api/auth/me`, analytics, and budgets were exercised.
- Browser walkthrough covered login, dashboard, transactions, budgets, analytics, insights, goals, recurring, categories, settings, mobile viewport, transaction create/delete, import dialog, sign-out, and protected-route behavior.
- A sign-in bug was found and fixed: after successful login the browser remained on `/login`. Auth success now navigates to `/`; browser login was verified landing on the dashboard.

Current build may report a Vite warning that the bundled JavaScript chunk is larger than 500 kB. It is a warning, not a build failure. Code splitting could reduce the client bundle size.

## 16. Design system and accessibility notes

Core palette tokens defined in CSS:

- Paper `#F7F6F2`
- Surface `#FFFFFF`
- Alternate surface `#F0EEE8`
- Border `#E3E0D7`
- Ink `#171713`
- Muted ink `#68665F`
- Forest accent `#1D4B3A`
- Income green `#2F7658`
- Expense terracotta `#B44D35`
- Warning ochre `#A97820`
- Danger red `#9E352B`
- Muted information `#536A68`

Responsive rules adapt the desktop sidebar to a compact navigation rail at tablet sizes and a drawer on small screens. Transaction tables switch to a stacked list on mobile. Main layout breakpoints are near 1024px and 700px.

The app uses semantic headings, explicit form labels, aria labels on several icon controls, and accessible dialog roles. The current modal implementation is lightweight; complete focus trapping/restoration and full accessibility QA are still improvement opportunities.

## 17. Known limitations and areas for future work

These are important distinctions between current implementation and the broader original product plan:

1. **Currency exponent handling:** conversion utilities currently assume two decimal places. INR, USD, and EUR fit that convention, but arbitrary zero- or three-decimal currencies are not generalized.
2. **Date/time behavior:** date-only storage and validation are present, but not every timezone, DST, leap-year, or month-boundary scenario has automated coverage.
3. **Recurring scheduler:** only manual run-now execution is wired; no cron/scheduler process. Catch-up of multiple overdue occurrences and robust month-end preservation need production-grade work/tests.
4. **Recurring run-now concurrency:** deterministic fingerprints help prevent duplicate transaction documents, but the complete multi-worker scheduler lifecycle is not yet a full recurring job engine.
5. **CSV import:** server preview and commit plus a basic frontend preview exist. No full user-driven column mapper, duplicate-resolution interface, persistent import history, or transaction rollback/batch transaction support.
6. **Analytics breadth:** several endpoints exist, but UI coverage and exact boundary logic are not comprehensive. Some monthly cashflow aggregation paths could use explicit zero-fill behavior.
7. **Budget UI:** create/list/delete are wired; full edit UX and deeper threshold boundary tests remain.
8. **Category UI:** create/archive are wired; richer edit, archived toggle, reassignment, transaction counts, and icon selector are not fully surfaced.
9. **Goal UI:** create/contribute/list are wired; richer contribution history and complete edit/archive/delete controls are not all surfaced.
10. **Transaction UI:** search/type/pagination and CSV controls are present; complete advanced filters, sort controls, tags UX, bulk selection actions, import duplicate selection, and full URL state synchronization remain potential enhancements.
11. **Insights breadth:** current deterministic rules include budget threshold, category increase, recurring count, and insufficient-history state. The original brief's unusual transaction, pace forecast, savings-rate trend, spending concentration, and health snapshot rules are not all implemented.
12. **Validation:** request validation is route-specific and not uniformly centralized; further bounds and safe ID checks would improve reliability.
13. **Account lifecycle:** sessions are stateless JWT cookies. There is no server-side session registry or all-session revocation.
14. **Error/loading UX:** core loading, empty, and error patterns exist, but some auxiliary forms and mutation flows could provide more consistent busy-state and notification handling.
15. **Automated frontend/E2E tests:** configured suite is backend Node tests; browser QA has been performed manually through the integrated browser, not as a maintained Playwright suite.
16. **Observability/deployment:** no production logging pipeline, rate-limiting layer, deployment manifests, container orchestration, or automated CI workflow is configured.
17. **Production readiness:** the app is a functional development/demo application. Review secrets, validation, session revocation, recurring execution, error handling, accessibility, and deploy configuration before production use.

## 18. Implementation audit and runtime details

### Backend organization

- `createApp()` is the server composition root. It registers Helmet, CORS, JSON parsing, cookies, origin defense, all route groups, helper functions, and a final error middleware in one module.
- `server/src/index.js` is intentionally thin: it loads configuration, connects Mongoose, creates the app, and listens on `0.0.0.0`.
- `server/src/models.js` contains all Mongoose schema and index definitions. The route layer is not split into controllers or services.
- Model relationships are reference/ObjectId based: Category, Budget, Goal, and Recurring records reference a User; Transactions and Budgets reference a Category; Goal contributions are embedded subdocuments.
- Mongo timestamps are enabled for User, Category, Transaction, Budget, Goal, and Recurring.
- The root JSON body limit is 1 MiB, but CSV preview is separately bounded to 2 MiB before parsing.
- The server is not configured with an npm `build` script because it is plain Node/ESM; the root build performs a syntax check for the entry file.

### Request and data correctness observations

- Most private queries include `userId`; transaction, budget, goal, recurring, category, and insight mutations follow this ownership pattern.
- Register and login normalize email with lowercase and trim. Login also does not impose the registration-only 10-character minimum.
- Profile updates mutate the loaded User document and save it. Currency changes are blocked once `hasFinancialRecords` is true.
- Transaction creation accepts either major-unit `amount` or minor-unit `amountMinor`; `amountMinor` wins when it is an integer. The UI and normal API usage send major units.
- Transaction updates accept major-unit `amount` and minor-unit `amountMinor`, but an invalid major-unit conversion can yield `null` and leave a field unchanged or Mongoose may reject it depending on the setter path.
- Bulk delete accepts at most 500 IDs and uses a user-scoped `$in` delete.
- Category delete is safer than a blind delete: it is rejected while transaction references exist.
- Budget and insight month calculations use exclusive upper date bounds of the first day of the next month.
- Month-key validation validates shape only; it does not reject invalid month numbers such as `2026-99`.
- Transaction date range filters use inclusive lower and upper bounds with string comparison. Since dates are ISO `YYYY-MM-DD`, this matches date-only ordering.
- `rangeMatch()` is present in `app.js` but is not currently used by the exported route handlers.
- Search text is escaped and applied case-insensitively to description, notes, and tags.
- CSV export has two formula defenses: `sanitizeCsv()` and `csvEscape()`; the returned file is UTF-8 BOM prefixed.
- CSV preview accepts several capitalized or alternate header names, but the commit path trusts the preview's normalized row object and revalidates ownership, date, amount, category, and type.
- CSV commit has no MongoDB transaction/batch write; it processes rows sequentially and reports independent success counts.

### Analytics and recurring behavior

- Analytics overview derives a previous period of the same duration immediately before the selected period.
- Analytics cashflow buckets only periods that contain data; it does not synthesize empty day/week/month buckets.
- Trend always builds the most recent 1–12 UTC calendar months and does not use the profile timezone.
- Calendar aggregation uses the exact year from the query and UTC year boundaries.
- Budget spent totals aggregate every transaction in the category for the month. The budget route does not explicitly filter `type:"expense"` but the category is required to be an expense category.
- Recurring run-now creates a hash fingerprint from rule ID and next-run date, checks for an existing transaction, and uses the Mongo unique sparse fingerprint index as a second guard.
- Recurring run-now uses a compare-and-set update on rule ID, user, active state, and current next-run date before reporting success.
- `advanceDate()` uses JavaScript UTC date arithmetic. Weekly and yearly advances are straightforward; monthly advances do not clamp to month-end, so Jan 31 may advance to Mar 3 rather than Feb 28/29.
- End dates are applied after advance; the schedule becomes paused when the next run would pass the end date.
- Recurring `PATCH` exposes supported schedule fields but the UI uses pause/resume and run-now as its normal controls.
- No process starts a scheduled recurring loop or catches up overdue rules at startup.

### Frontend architecture

- Both client source modules use the same API resolution pattern: `VITE_API_URL` when present, otherwise `http://localhost:5001`.
- [main.jsx](/Users/DELL/Desktop/Fin-Tracker/client/src/main.jsx) owns the auth context, routing, app shell, dashboard, ledger, analytics, insights, budgets, and goals.
- [pages-extra.jsx](/Users/DELL/Desktop/Fin-Tracker/client/src/pages-extra.jsx) exports the recurring, categories, and settings pages.
- The app root is memoized on `globalThis.__FINTRACK_ROOT__`, which makes repeated module execution in the same runtime reuse the React root.
- React StrictMode is enabled.
- Auth state starts as `undefined` while `/api/auth/me` is in flight, `null` after unauthenticated results, and a user object after login.
- Protected routes redirect unauthenticated users to `/login`; the login page redirects an already-authenticated user to `/`.
- Login and registration call the API, update auth context, and explicitly navigate to `/`.
- Navigation state is desktop sidebar at widths above 1024px, compact rail from 701–1024px, and mobile drawer at 700px and below.
- Transaction search, type, page, and limit are stored in state and synchronously reflected in the URL query string. Other server-supported filters are not fully mirrored in the UI.
- API mutations send credentials via `fetch(..., { credentials: "include" })`; no JWT is read or written by JavaScript.
- The UI has no centralized state library or React Query cache. Each route primarily uses a local `useData()` hook.
- The transaction, budget, goal, recurring, category, and settings pages rely on browser confirmations or modal forms for mutations.
- Modal components provide Escape handling and body overflow locking on the shared transaction modal, while focus trapping and focus restoration are not implemented globally.
- Recharts is used for the dashboard trend and analytics bar/pie views. Lucide supplies interface icons.
- The analytics page has hard-coded category date bounds (`2026-01-01` through `2027-01-01`) rather than deriving them from current profile data.
- The calendar heatmap does not render one span for every day; it renders aggregate records for active expense dates and may be sparse for inactive days.
- The settings page can change profile preferences and password and delete the account, but it does not offer a dedicated confirmation modal for account deletion beyond the browser confirmation plus password form.

### Seed behavior

- Normal seeding is idempotent for the demo account and category records.
- Normal seeding removes demo transactions and budgets only when they match deterministic seed markers, then recreates the demo dataset.
- `--reset-demo` removes all transaction, budget, goal, recurring, and category records owned by the demo account before recreating them.
- The reset option does not delete other demo-related or non-demo data outside the demo `userId`.
- The seed updates or creates 12 default categories, seven month offsets of transactions, current-month budgets, three goals, and four recurring rules.
- Seed dates and month formulas are relative to the UTC date at run time, while category and transaction amounts use fixed formulas.
- The seed script prints demo credentials to local console output and therefore should not be run in a production log environment.

### Build, test, and deployment assets

- `client/dist/` is generated build output and is excluded from source control.
- `client/vercel.json` rewrites all paths to `/index.html`, allowing direct refreshes of React routes in a Vercel SPA deployment.
- `client/.env` currently contains a local `VITE_API_URL`; deploy builds must supply the intended API URL as a Vite environment variable.
- No server build manifest or container file is present in the workspace snapshot. Deployment configuration is external to the repository at present.
- The test suite uses `mongodb://localhost:27017/fintrack_test`, drops only that test database, and requires a local MongoDB instance.
- Utility tests cover minor-unit conversion, date-only validation, month-key shape, and deterministic CSV fingerprints.
- Integration tests cover registration, cross-user transaction ownership, export, CSV import/duplicate behavior, recurring run-now, origin rejection, and logout.

## 19. Suggested approach for future changes

1. Read the relevant route/component/model before editing; preserve unrelated local changes.
2. Keep private records scoped by the authenticated user's `userId` in every query and mutation.
3. Keep monetary storage in integer minor units and use a single conversion policy at API boundaries.
4. Treat transaction dates as date-only strings; avoid local timestamp parsing that shifts calendar dates.
5. Add or update Node tests for domain rules and integration tests for ownership/route behavior.
6. Run:

   ```bash
   npm run test
   npm run build
   npm run lint
   ```

7. When changing a visible flow, exercise it in the browser at desktop and mobile widths.
8. Update `README.md` and `walkthrough.md` when commands, actual capabilities, or verification outcomes change.
9. Never describe a capability as complete if only an endpoint, static UI, or unverified mock behavior exists.

## 20. Project deliverables and reference documents

- `README.md` — short setup, commands, demo credentials, architecture, API summary, and limitations.
- `implementation_plan.md` — high-level milestone architecture and decisions.
- `task_checklist.md` — completion checklist.
- `walkthrough.md` — implementation scope and verification record.
- `context.md` — this expanded technical/product handoff.
