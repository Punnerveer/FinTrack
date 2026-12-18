# FINTRACK 2.0 — MASTER REDESIGN & FULL-STACK IMPLEMENTATION PROMPT

## ROLE AND EXPECTATIONS

Act as a senior full-stack engineer, product designer, UX architect, database designer, and quality-assurance engineer working directly inside my existing FinTrack repository.

You are not being asked to generate a new application or merely suggest improvements. You are being asked to **understand the existing application, redesign its user experience, implement the required functionality, integrate it with the existing backend and database, and verify that the complete application works.**

Think like an experienced product engineering team building a personal finance product that real people should be comfortable using every day.

Your work must combine:

- Strong product thinking.
- Practical user-centred design.
- Consistent and polished frontend implementation.
- Correct backend functionality.
- Reliable financial calculations.
- Database integrity.
- Authentication and security.
- Responsive desktop and mobile experiences.
- Testing and regression prevention.

Treat this as a substantial product upgrade to an existing, deployed MERN application.

**Do not stop after analysing the repository. Do not stop after creating an implementation plan. Do not merely describe the code that should be written. Actually implement the improvements.**

Use the tools available to you in VS Code Agent mode to inspect the codebase, edit files, execute appropriate commands, run tests, diagnose errors, and correct them.

Work systematically. Do not sacrifice correctness to finish quickly.

---

# 1. PROJECT IDENTITY AND EXISTING CONTEXT

The application is called **FinTrack — A MERN Stack Personal Finance Ledger**.

Existing production application:

- Frontend: https://fin-track-delta-ten.vercel.app
- Backend: https://fintrack-hzn1.onrender.com
- GitHub repository: https://github.com/Punnerveer/FinTrack

These URLs are provided for project context. The local repository is your primary source of truth. Do not assume that the deployed application and current local working tree are identical.

## 1.1 Existing technology stack

The project is built using:

### Frontend

- React 19.
- Vite.
- React Router DOM.
- Recharts for charts and analytics.
- Lucide React for icons.
- Custom CSS for styling.
- JavaScript and JSX.

### Backend

- Node.js.
- Express 5.
- ES modules.
- MongoDB Atlas.
- Mongoose.
- REST APIs.
- JWT-based authentication.
- bcryptjs for password hashing.
- HttpOnly authentication cookies.
- cookie-parser.
- Helmet.
- CORS.
- Papa Parse for CSV handling.

Verify all actual package versions and dependencies from the existing package manifests before changing anything.

### Deployment

- Frontend hosted on Vercel.
- Backend hosted on Render.
- Database hosted on MongoDB Atlas.

Preserve this architecture.

Do not migrate the project to Next.js, Next.js API routes, Firebase, Supabase, PostgreSQL, or another framework.

Do not introduce Redux, TypeScript, Tailwind, or a new UI framework merely because you prefer them. Reuse the current implementation and installed dependencies wherever possible.

## 1.2 Existing application functionality

FinTrack already contains several working modules. Your job is to improve and connect them, not discard them.

Existing functionality includes:

1. User registration, login, logout, and profile management.
2. Dashboard with income, expenses, net cash flow, savings rate and spending trends.
3. Transaction creation, editing, deletion and listing.
4. Categories and payment methods.
5. Transaction search, filters and pagination.
6. CSV transaction import and export.
7. Monthly category budgets.
8. Savings goals and contributions.
9. Recurring transaction rules.
10. Analytics and spending breakdowns.
11. Calendar activity.
12. Rules-based FinTrack Intelligence.
13. User settings, currency, locale and timezone preferences.
14. Profile, password and account management.

Some implementation details are already available in the project:

- Existing analytics endpoints support date parameters in at least some calculations.
- Transaction queries support several filtering and summary operations.
- CSV import/export already exists.
- Budget and goal functionality already exists.
- Recurring rules support manual execution.
- FinTrack Intelligence uses deterministic, rules-based calculations.
- Financial amounts are stored using integer minor units.
- The backend uses per-user data scoping and cookie-based authentication.

**Verify each of these facts in the source code. Do not assume an existing feature works merely because its UI or endpoint exists.**

Some frontend functionality is concentrated in relatively large files, including files such as `main.jsx`, `pages-extra.jsx` and `styles.css`. The backend may also have centralised route and model files. Inspect the actual repository before choosing how to refactor it.

---

# 2. THE CENTRAL PRODUCT PROBLEM

FinTrack currently has several useful features, but the experience is too dependent on navigating between modules.

A user should not have to understand the application's internal navigation to accomplish basic financial tasks.

The product needs to answer three fundamental questions:

1. **Where did my money go?**
2. **How can I record and manage my financial activity without unnecessary effort?**
3. **What useful information can I understand or act upon using the records I have entered?**

Consider the following real user scenarios:

- A student buys lunch for ₹120 and wants to record it immediately.
- A user wants to know exactly how much they spent during the last 17 days.
- Someone wants to compare expenses during the last three months with the preceding three months.
- A user wants to discover their highest-spending category.
- Someone searches for all Dining transactions from a particular month.
- A user wants to see whether they are likely to exceed their monthly budget.
- Someone wants to record another transaction similar to yesterday's transaction.
- A user wants to know how much remains to reach a savings goal.
- Someone wants to find a particular expense without manually searching through multiple pages.

The new experience must make these tasks simple, predictable and efficient.

## Product design principle

**Minimise the effort required to record, find, understand and manage financial information.**

Do not make the interface unnecessarily complicated just to showcase more functionality.

Every new feature must solve an identifiable user problem.

---

# 3. NON-NEGOTIABLE DEVELOPMENT RULES

These rules apply throughout the entire implementation.

## 3.1 Protect the existing application

Before modifying anything:

1. Inspect the complete repository structure.
2. Read the frontend and backend package manifests.
3. Read the README and existing project documentation.
4. Inspect the authentication flow.
5. Inspect API routes, middleware, models and database utilities.
6. Inspect every major frontend page and shared component.
7. Inspect the styling system and reusable UI patterns.
8. Identify the existing API request helper and authentication handling.
9. Inspect the current tests and available npm scripts.
10. Run the existing validation or build commands where practical to establish a baseline.

Check Git status before editing.

If existing uncommitted changes are present, preserve them. Never reset, clean, overwrite or discard unrelated changes.

Do not execute destructive Git commands.

Do not modify production data.

Do not run database deletion, collection dropping, or destructive migrations.

## 3.2 Reuse existing functionality

Before writing new backend routes, inspect the existing routes.

Before implementing a new calculation, inspect the existing aggregation and utility functions.

Before creating a new component, check whether a suitable reusable component already exists.

Before adding a dependency, determine whether the current stack can already perform the required task.

Avoid duplicate APIs, duplicate calculations, duplicate form components and multiple competing state-management systems.

Where an existing endpoint can be improved, prefer extending it while maintaining compatibility with existing callers.

## 3.3 Security and sensitive configuration

Preserve all existing security mechanisms.

- Keep authenticated user data isolated by user ID.
- Continue using the existing authentication middleware.
- Preserve HttpOnly cookie authentication.
- Preserve password hashing.
- Preserve CORS and origin validation.
- Keep Helmet protections.
- Never expose JWT secrets.
- Never hardcode production API URLs into components.
- Never place database credentials or tokens in source code.
- Never print the contents of `.env` files or secrets into terminal output, logs, reports or documentation.
- Use `.env.example` only for documenting variable names and safe placeholder values.

Do not loosen authentication or CORS rules simply to make local development convenient.

Do not use client-supplied user IDs as the basis for financial data ownership. Determine the authenticated user on the server.

## 3.4 Financial correctness

This is a financial application. Incorrect calculations are serious bugs.

- Continue using the existing integer minor-unit money representation.
- Avoid floating-point arithmetic for stored financial amounts.
- Convert values to display currency only at the presentation layer.
- Respect user currency and locale settings.
- Use consistent rounding rules.
- Avoid double-counting.
- Handle zero income and zero transactions.
- Handle negative cash flow.
- Validate transaction types.
- Keep transaction dates consistent with the configured timezone.
- Handle month boundaries and year boundaries correctly.
- Do not present calculated cash flow as an actual bank balance.

## 3.5 Design consistency

Do not replace FinTrack's existing visual identity with a generic banking template.

Inspect the current typography, backgrounds, spacing, colours, buttons, borders, cards, navigation, modal design and interaction patterns.

Preserve the established FinTrack aesthetic. If the existing editorial-ledger direction uses warm paper surfaces, restrained forest-green accents, serif display headings, generous whitespace and subtle dividers, retain those characteristics.

Improve the interface within that visual language.

Avoid:

- Excessive gradients.
- Random coloured cards.
- Unnecessary animation.
- Oversized dashboard cards.
- Dense tables on mobile.
- Decorative charts that communicate no useful information.
- Unrelated visual redesigns.
- Inconsistent button styles.
- Too many competing accent colours.

The target is a polished, cohesive and useful financial application.

## 3.6 No unsupported integrations

Stay within the project's realistic MERN capabilities.

Do not add:

- Automatic bank synchronisation.
- Automatic UPI tracking.
- Actual bank payments.
- Payment gateway integrations.
- Third-party financial account aggregators.
- Paid AI APIs.
- External LLMs.
- AI-generated financial advice.
- Stock market tracking.
- Investment recommendations.
- Background recurring payments.

Rules-based calculations and statistics are sufficient for this product.

The recurring feature currently represents ledger rules, not an automatic payment system or guaranteed background transaction scheduler. Keep that distinction clear.

---

# 4. IMPLEMENTATION WORKFLOW

Complete the project through the following internal stages.

## Stage A — Repository discovery

Map the existing architecture.

Identify:

- Frontend entry points.
- Route configuration.
- Layout and navigation components.
- Page components.
- Global state and context.
- API request utilities.
- Authentication state.
- Transaction API implementation.
- Analytics API implementation.
- Budget routes and models.
- Goal routes and models.
- Recurring transaction routes and models.
- Insight generation logic.
- CSV import/export logic.
- Shared CSS and styling variables.
- Existing testing utilities.

Document the existing functionality and identify gaps.

Do not assume the file names in this prompt are exact. Discover the actual project structure.

## Stage B — Baseline validation

Run the existing checks using commands defined in the package manifests.

Check whether:

- Frontend builds.
- Backend syntax is valid.
- Existing tests pass.
- Authentication works in the existing test setup.
- Existing API response formats are understood.
- Existing date and money utilities are understood.

Record existing failures separately from failures introduced by your modifications.

Do not silently rewrite working code simply to make the baseline cleaner.

## Stage C — Internal implementation plan

Before modifying the code, determine:

1. Which existing files need changes.
2. Which existing components can be reused.
3. Which components should be extracted.
4. Which API endpoints can be reused.
5. Which backend endpoints genuinely need changes.
6. Which schema changes are necessary.
7. Which tests should be added.
8. Which existing functionality could be affected.

Plan the implementation in logical, testable stages.

**Do not stop here. Continue into implementation without waiting for a separate user message.**

If a necessary architectural decision has a reasonable safe default, choose it, document it and proceed.

Ask for clarification only when genuinely necessary to avoid destructive changes or a major incompatible decision.

## Stage D — Implement

Work across frontend and backend as necessary.

After each major area:

- Inspect the diff.
- Check imports and exports.
- Check references to modified APIs.
- Run relevant tests or build commands.
- Correct errors before moving on.

Do not simply generate several pages of UI disconnected from the backend.

## Stage E — Final validation

After implementation:

- Run frontend production build.
- Run backend syntax and validation checks.
- Run the available test suites.
- Test new calculations.
- Test date boundaries.
- Test authenticated API access.
- Test per-user isolation.
- Check responsive layouts.
- Check whether existing features still function.
- Fix all errors that can be fixed safely within the repository.

Do not claim a feature is fully tested when you have only inspected its source code.

---

# 5. GLOBAL APPLICATION EXPERIENCE

Redesign the application shell to make frequently used actions accessible from anywhere.

## 5.1 Global Add Transaction action

The Add action must be accessible on all authenticated pages.

Desktop:

- Place a clear Add action in the primary application header or another location consistent with the established navigation.
- Make it visually prominent enough to find immediately.
- Do not make it overpower the FinTrack brand or main content.

Mobile:

- Provide an accessible, thumb-friendly floating Add button or equivalent persistent action.
- Avoid covering important controls or content.
- Respect safe-area insets on modern phones.

The Add action must open a shared Quick Add interface, not navigate users to the Transactions page.

Implement this as a reusable component mounted in the authenticated application layout.

Do not separately implement five versions of the Quick Add form for five pages.

## 5.2 Global navigation

Inspect the existing navigation and improve its grouping and consistency.

The application should clearly expose:

- Dashboard.
- Transactions.
- Analytics.
- Budgets.
- Goals.
- Insights / FinTrack Intelligence.
- Additional utilities such as recurring rules, categories and settings.

Retain existing routes unless there is a clear reason to improve them.

Make the active page easy to identify.

Do not overcrowd the primary navigation with every minor setting.

Ensure that returning to a previous page does not needlessly discard the user's filters or navigation context.

## 5.3 Shared interaction patterns

Create consistent reusable patterns for:

- Loading indicators.
- Skeleton states.
- Empty states.
- Error states.
- Retry actions.
- Success notifications.
- Confirmation dialogs.
- Form validation.
- Toast messages.
- Dropdowns.
- Modal or drawer behaviour.

A successful save should not require a full-page refresh.

The interface must communicate what happened after each important action.

---

# 6. FEATURE ONE — QUICK ADD TRANSACTION SYSTEM

**Priority: Critical.**

This is the first major feature to implement.

The current workflow requires users to navigate into the Transactions module to record an expense. Redesign it so the user can record a simple expense in seconds.

## 6.1 Quick Add interface

Build one reusable Quick Add component.

On desktop, use a compact modal, popover or right-side panel based on the existing design system.

On mobile, use a bottom sheet or mobile-optimised full-height panel.

The form should contain:

### Required fields

1. Transaction type.
2. Amount.
3. Category.

### Optional fields

1. Description.
2. Transaction date.
3. Payment method.
4. Notes.
5. Tags, if the tag feature is implemented.

## 6.2 Interaction design

When the user opens Quick Add:

1. Expense should be the initial selected type unless existing user preferences indicate otherwise.
2. Automatically focus the amount field.
3. Show the selected currency.
4. Allow the user to enter a monetary value naturally.
5. Present common categories as visual selectable items.
6. Allow the user to open the complete category selector.
7. Default the date to today in the user's configured timezone.
8. Preselect the last-used payment method where available.
9. Keep descriptions optional.
10. Clearly show the final transaction type and amount before saving.

The user should not have to fill in unnecessary information to record an ordinary expense.

## 6.3 Smart defaults

Implement deterministic preferences using existing transaction history.

Recent categories:

- Retrieve or calculate the user's recently used categories.
- Display a short list of frequently used categories.
- Prioritise categories used frequently or recently.
- Provide access to all categories.
- Do not assume a category if the choice is uncertain.

Recent payment method:

- Remember the last-used payment method.
- Store it as a non-sensitive preference.
- Scope local preferences to the authenticated user.
- Do not allow one user's preference to appear in another user's session.

Description assistance:

- Where practical, suggest recent descriptions.
- Allow the user to reuse a previous transaction as a starting template.

## 6.4 Repeat previous transaction

Add an option to repeat a previous transaction.

For example, if the user previously recorded:

- Expense: ₹80.
- Category: Transport.
- Payment method: UPI.
- Description: Bus fare.

Opening Repeat should prefill the Quick Add form.

It must not immediately create a new transaction.

The user must be able to change the amount, date, description, category and payment method before saving.

## 6.5 Save and add another

Offer a secondary action for users recording multiple transactions:

**Save & Add Another**

After a successful save:

- Reset the amount.
- Keep the previously selected type where sensible.
- Optionally retain category and payment method.
- Keep the form open.
- Focus the amount field again.

Do not make the form cumbersome.

## 6.6 Duplicate warning

Implement a non-blocking duplicate transaction warning.

Use existing user data to compare recently recorded transactions using a sensible combination of:

- Amount.
- Date.
- Type.
- Category.
- Description.
- Possibly payment method.

A potential match should produce a warning:

"This looks similar to a transaction you recently recorded."

Offer:

- Review existing transaction.
- Continue anyway.
- Cancel.

Never silently reject a transaction just because it resembles another one. Two identical daily purchases can be legitimate.

## 6.7 Undo after adding

After a successful quick-add operation, show a temporary success toast with an Undo action.

Only implement this where the existing delete API or a safe reversible operation supports it.

For an undo operation:

- Identify the exact transaction created by the recent action.
- Call the authenticated backend operation.
- Confirm the operation succeeded before showing it as undone.
- Ensure the transaction belongs to the authenticated user.
- Avoid deleting unrelated transactions.
- If undo fails, explain that the transaction remains recorded.

Do not simulate undo by changing frontend state while leaving the backend transaction untouched.

## 6.8 Keyboard and accessibility

Support:

- Enter to submit when appropriate.
- Escape to close.
- Correct autofocus.
- Visible focus indicators.
- Proper labels.
- Accessible form error messages.
- Keyboard navigation.
- Focus trapping and restoration for modal interfaces.

Avoid interfering with normal keyboard behaviour when the user is typing inside another field.

## 6.9 Integration requirements

Use the existing transaction creation endpoint and established API helper.

Do not duplicate transaction creation logic.

After a successful transaction:

- Update dashboard data.
- Update transaction lists.
- Update any visible analytics if the current page depends on the changed information.
- Refresh relevant budget indicators.
- Preserve the current navigation location.
- Preserve unrelated user filters.

Use existing state-management conventions. Add a lightweight shared refresh mechanism only if genuinely necessary.

---

# 7. FEATURE TWO — FLEXIBLE ANALYTICS ENGINE

**Priority: Critical.**

Analytics needs a proper redesign.

The user must be able to determine spending over any date range.

The most important requirement is:

**A user must be able to select exactly the last 17 days, the last 90 days, a custom period, or any other date range and immediately see accurate financial calculations.**

## 7.1 Shared date-range selector

Implement one reusable DateRangeSelector component.

Provide these preset options:

- Today.
- Yesterday.
- Last 7 days.
- Last 30 days.
- Last 90 days.
- This week.
- Last week.
- This month.
- Last month.
- Last 3 months.
- Last 6 months.
- This year.
- Custom range.

Distinguish clearly between rolling periods and calendar periods.

For example:

- Last 90 days means a rolling 90-day interval.
- This month means the current calendar month up to today.
- Last month means the previous complete calendar month.
- This week means the current calendar week according to the application's chosen week-start convention.

## 7.2 Custom date selection

The Custom option must allow:

- Start date.
- End date.
- Applying the selection.
- Clearing the selection.
- Visible representation of the selected range.

Validate:

- Start date cannot exceed end date.
- Future dates should be handled sensibly.
- Extremely large ranges should not cause unbounded database queries.
- Date controls should work on desktop and mobile.

Display the selected dates clearly.

Do not force users into predefined ranges.

## 7.3 Date handling and timezone correctness

This area requires special care.

Inspect the existing date fields, date utilities, user timezone settings and MongoDB query conventions.

Use the project's existing date utilities where suitable.

For date-only financial records:

- Interpret calendar dates consistently.
- Respect the user's configured timezone.
- Construct inclusive user-visible date ranges correctly.
- Prefer a well-defined start-inclusive and next-day-exclusive backend interval.
- Avoid accidental UTC/local conversion errors.
- Avoid off-by-one-day errors caused by using JavaScript Date incorrectly.

Test:

- First day of a month.
- Last day of a month.
- Year changes.
- Leap years.
- Users in different timezones.
- Transactions near midnight.
- Empty periods.
- Custom ranges of exactly one day and 17 days.

## 7.4 One selected range must control the entire analytics page

When the date range changes, all relevant analytics sections must update together.

Do not make the user select the same period independently for each chart.

The selected range must control:

1. Total expenses.
2. Total income.
3. Net cash flow.
4. Average daily expenses.
5. Transaction count.
6. Highest transaction.
7. Average transaction amount.
8. Savings rate.
9. Category breakdown.
10. Spending trends.
11. Cash-flow trends.
12. Spending calendar.
13. Period comparison.
14. Relevant filtered transaction links.

Use reusable date calculations.

Keep the date-range state consistent across the page.

Where useful, synchronise the selection with URL query parameters so that:

- A selected analytics range can be bookmarked.
- Refreshing the page retains the selection.
- Navigation back from a drill-down can restore the previous state.
- A shared link can represent the selected report period.

Avoid unnecessary global state if URL-based state and local component state are sufficient.

## 7.5 Core financial metrics

Display these metrics prominently.

### Total expenses

Sum all expense transactions within the selected date range.

### Total income

Sum all income transactions within the selected date range.

### Net cash flow

Calculate:

`Total income - Total expenses`

This is a transaction-derived cash-flow figure.

Do not label it as an account balance.

### Average daily spending

Calculate:

`Total expenses / Number of calendar days in selected period`

Include days with zero transactions.

Do not divide by the number of days on which transactions occurred.

### Transaction count

Show the number of matching transactions.

Where helpful, distinguish income count from expense count.

### Highest transaction

Display the largest individual expense in the selected period.

Include date, category and description where available.

### Average expense

Calculate total expenses divided by the number of expense transactions.

Handle zero expense transactions correctly.

### Savings rate

Calculate:

`(Total income - Total expenses) / Total income * 100`

When income is zero, show a clear unavailable state rather than dividing by zero.

A negative rate is valid when expenses exceed income.

Clearly describe this as a transaction-derived savings-rate estimate.

## 7.6 Period comparison

Implement a previous-period comparison.

For custom ranges:

- Determine the exact number of calendar days in the selected range.
- Compare with an immediately preceding interval of equal length.
- Display the dates of both periods.

For month-to-date comparisons:

- Compare equivalent elapsed calendar days in the previous month where sensible.
- Make the compared dates visible.
- Do not silently compare an incomplete month against a complete month.

For completed calendar months:

- Compare with the preceding completed calendar month.

Display:

- Current expense total.
- Previous expense total.
- Absolute difference.
- Percentage difference.
- Increase or decrease state.
- Clear explanation of the comparison interval.

If previous-period data is unavailable, say so.

Do not create misleading percentage comparisons when the previous amount is zero.

## 7.7 Spending trend chart

Use the existing Recharts implementation.

Allow meaningful aggregation:

- Daily.
- Weekly.
- Monthly.

Use a sensible default based on range size:

- Short ranges: daily.
- Medium ranges: weekly.
- Longer ranges: monthly.

Allow the user to change aggregation manually.

Ensure all periods appear in the dataset, including periods with zero transactions.

A 17-day chart must contain 17 daily positions, even if the user recorded expenses on only five of those days.

Avoid misleading gaps caused by omitting zero-activity dates.

Provide:

- Clear labels.
- Exact values in tooltips.
- Currency formatting.
- Accessible descriptions.
- Proper responsive sizing.
- Useful empty states.

## 7.8 Category breakdown

Show spending by category.

For each category, display:

- Category name.
- Total amount.
- Percentage of total expenses.
- Number of transactions, where useful.

Allow users to sort by:

- Highest spending.
- Lowest spending.
- Highest transaction count.

Clicking a category must open the Transactions page with the relevant filters already applied.

Transfer:

- Category.
- Expense type.
- Start date.
- End date.
- Any relevant sorting.

Do not force users to reproduce the same filters manually.

## 7.9 Spending calendar

Implement a complete calendar-style activity display.

Requirements:

- Show all calendar days.
- Include zero-spending dates.
- Indicate the relative intensity of spending.
- Allow month navigation.
- Show the exact daily total on hover or tap.
- Clicking a date opens transactions for that date.
- Support the user's timezone.
- Work on desktop and mobile.

Do not generate a calendar using only dates that contain transactions.

## 7.10 Analytics empty state

When the selected period contains no data:

- Clearly state that no transactions were found.
- Do not display misleading zeros as if they were verified spending activity.
- Offer an Add Transaction action.
- Offer an option to change the date range.

---

# 8. FEATURE THREE — TRANSACTION LEDGER REDESIGN

**Priority: Critical.**

The Transactions page should become a genuinely useful financial ledger.

## 8.1 Advanced filtering

Expose filters for:

- Search text.
- Start date.
- End date.
- Transaction type.
- Category.
- Payment method.
- Minimum amount.
- Maximum amount.
- Tags, if available.

Search should inspect relevant transaction fields, including description, notes and category where supported.

Do not retrieve the entire database into the browser to implement filtering.

Use server-side filtering and pagination.

Validate all filter parameters on the backend.

## 8.2 Sorting

Support:

- Newest first.
- Oldest first.
- Highest amount.
- Lowest amount.

Use a safe sort-field whitelist.

Do not accept arbitrary MongoDB field names from client requests.

## 8.3 Filter chips

Show active filters visibly.

Examples:

- Last 90 days.
- Food.
- Expense.
- UPI.
- ₹100–₹1,000.

Allow individual filter removal and a clear-all action.

Make filters retain their state during pagination.

## 8.4 Filtered transaction summary

When a user filters transactions, show a summary of all matching records.

Example:

Food expenses — Last 90 days.

Display:

- Total Food spending.
- Number of matching transactions.
- Average transaction amount.
- Highest individual expense.
- Net amount where applicable.

Critical rule:

**The summary must represent all matching database records, not just the records currently visible on the pagination page.**

Implement an appropriate aggregation query or extend the existing transaction summary response.

Do not compute totals by summing only the current page of React-rendered rows.

## 8.5 Transaction interactions

Improve transaction rows/cards.

Each transaction should show the most useful information clearly:

- Description.
- Category.
- Date.
- Payment method, where relevant.
- Amount.
- Income/expense distinction.

Provide clear actions for:

- View details.
- Edit.
- Delete.

Keep current edit functionality working.

Where practical, support faster inline editing of simple fields such as description or amount on desktop, but preserve a reliable full edit form.

Do not force inline editing on mobile.

## 8.6 Bulk selection and operations

Where consistent with the existing API:

- Add row selection.
- Select all visible rows.
- Show the selected count.
- Delete selected transactions.
- Support bulk category changes if reliable.
- Support bulk tag operations if tags are implemented.
- Export selected transactions.

Always use clear confirmation for destructive actions.

Ensure the backend verifies every affected record belongs to the authenticated user.

Handle partial failures accurately.

## 8.7 URL-synchronised filters

Preserve useful transaction filters in query parameters.

For example, an analytics category drill-down should be representable as a filtered Transactions URL.

When the user navigates back, preserve the previous filter state.

Avoid losing filters when editing or returning from a transaction detail panel.

---

# 9. FEATURE FOUR — DASHBOARD RESTRUCTURING

**Priority: High.**

Make the dashboard a useful financial command centre.

The dashboard should answer everyday questions quickly.

## 9.1 Dashboard hierarchy

Organise the information in this order.

### Section 1: Financial overview

Display:

- Total income.
- Total expenses.
- Net cash flow.
- Savings rate.
- Relevant period label.

Give spending meaningful visual emphasis.

Do not show a fictional bank balance.

### Section 2: Date controls

Provide useful ranges:

- This month.
- Last month.
- Last 30 days.
- Last 90 days.
- Custom.

Where the same reusable analytics period state can be shared, use it.

Do not build a separate incompatible date calculation system.

### Section 3: Quick actions

Display:

- Add expense.
- Add income.
- View analytics.
- Import CSV.

All actions should work.

### Section 4: Spending breakdown

Show category-level spending.

Clicking a category should lead to filtered transactions.

### Section 5: Spending trend

Show a meaningful period trend.

Use readable labels and useful tooltips.

### Section 6: Recent transactions

Display a concise list of recent financial activity.

Add a View All action.

### Section 7: Budget monitoring

Show current-month budget progress separately from other date-range metrics.

Display remaining amounts and warning states.

Be careful when the dashboard is showing a custom historical range: current-month budgets must not be presented as if they belong to that historical period.

### Section 8: Useful observations

Show selected actionable insights.

Avoid repeating all the information already visible in the financial overview.

## 9.2 Dashboard interactions

- Quick Add must open without leaving the dashboard.
- Spending category clicks must open filtered transactions.
- Recent transaction clicks must open edit/detail.
- Budget warnings must navigate to the responsible budget.
- Insights must link to supporting data.
- Changing the dashboard date range must update the relevant metrics consistently.

Keep the dashboard clean. Do not attempt to display every feature simultaneously.

---

# 10. FEATURE FIVE — BUDGET MANAGEMENT 2.0

**Priority: High.**

Make budgets more useful than simple spending-progress bars.

## 10.1 Budget editing

The user should be able to:

- Create a budget.
- Edit its limit.
- Change the relevant category where valid.
- Delete a budget.
- View monthly budget history.

Do not force users to delete and recreate a budget just to change its amount.

Inspect the current model and API before adding new fields or routes.

Use an existing update endpoint if available. Implement the missing update operation if necessary.

## 10.2 Budget progress

Each budget card should display:

- Category.
- Monthly limit.
- Amount spent.
- Amount remaining.
- Percentage used.
- Warning status.
- Month.
- Relevant date range.

The remaining amount should be immediately visible.

Example:

Dining budget: ₹4,000.

Spent: ₹3,200.

Remaining: ₹800.

Used: 80%.

Approaching limit.

## 10.3 Budget warning states

Use meaningful states:

- Normal.
- Approaching limit.
- Near limit.
- Exceeded.

Respect any existing user-configurable warning thresholds.

Do not introduce inconsistent thresholds in multiple frontend components.

Centralise the calculation.

## 10.4 Spending projections

Introduce a basic deterministic budget projection.

Example:

- Monthly budget: ₹5,000.
- Spent: ₹3,000.
- Days elapsed: 15.
- Total days in month: 30.

Projected total:

`Current spending / Days elapsed * Days in month`

Projected total: ₹6,000.

Potential overspend: ₹1,000.

Display a message:

"At your current spending pace, you may exceed this budget by ₹1,000."

Important:

- This is a projection, not a guarantee.
- Use the correct month length.
- Handle the first day of the month.
- Do not create alarming warnings when data is insufficient.
- Do not make projections based on future or incomplete records.
- Make the methodology understandable.

## 10.5 View contributing transactions

Clicking a budget card or its spending amount should open the Transactions page with:

- Relevant category.
- Expense type.
- Relevant budget month.

The user must be able to see exactly which transactions contribute to the budget.

## 10.6 Copy previous month's budgets

Add a convenience action:

**Copy last month's budgets**

The default behaviour should not create duplicate category budgets.

Where a destination month already contains some budgets:

- Identify which categories already have budgets.
- Clearly show what will be copied.
- Prefer copying missing category budgets by default.
- If replacing existing limits is offered, ask for explicit confirmation.

Do not silently overwrite user-configured budget amounts.

## 10.7 Optional budget rollover

If the existing schema and accounting approach support it safely, provide an optional rollover setting.

Do not implement rollover by quietly changing historical budget records.

Make it explicit, understandable and disabled by default.

If a reliable implementation would require excessive accounting changes, document it as a deferred feature rather than compromising the existing system.

---

# 11. FEATURE SIX — SAVINGS GOALS 2.0

**Priority: High.**

Make savings goals feel like actual progress tracking.

## 11.1 Goal cards

Display:

- Goal title.
- Target amount.
- Current saved amount.
- Remaining amount.
- Completion percentage.
- Target date.
- Status.

Provide a clear Add Contribution action.

## 11.2 Contribution history

Users should be able to inspect:

- Contribution amount.
- Date.
- Note.
- Total contributed.
- Historical progress.

Allow editing or correcting a contribution.

Allow deletion only with confirmation.

Inspect the existing goal schema before choosing whether contributions should remain embedded, use a separate collection or use an existing ledger structure.

Do not create duplicate contribution records.

## 11.3 Goal editing and archiving

Support:

- Edit goal title.
- Edit target amount.
- Edit target date.
- Pause or archive.
- Restore an archived goal where appropriate.
- Delete with explicit confirmation.

Do not make an ordinary goal disappear simply because the user edits its target.

## 11.4 Goal progress estimates

Calculate:

- Amount remaining.
- Completion percentage.
- Average contribution.
- Required monthly contribution to reach the deadline.
- Whether the current contribution pace is sufficient.

For required contribution:

`Remaining target amount / Remaining contribution periods`

Handle:

- No target date.
- Past target date.
- Already completed goal.
- Zero remaining amount.

Be transparent about assumptions.

## 11.5 Prevent financial double-counting

Important:

A goal contribution is not automatically an expense.

Do not count goal contributions as ordinary spending unless the user separately records a real outgoing transaction.

Keep goal-tracking figures distinct from the expense and cash-flow summaries.

---

# 12. FEATURE SEVEN — RECURRING TRANSACTIONS 2.0

**Priority: Medium.**

Improve recurring-rule usability without misrepresenting the existing functionality.

## 12.1 Recurring rule interface

Display:

- Rule name.
- Amount.
- Income/expense type.
- Category.
- Frequency.
- Next scheduled date.
- Last generated date.
- Status.

## 12.2 Rule editing

Support editing:

- Amount.
- Description.
- Category.
- Payment method.
- Frequency.
- Next date.
- Status.

## 12.3 Rule controls

Provide:

- Pause.
- Resume.
- Skip next occurrence.
- Manually generate next transaction.
- View generation history.

Explain clearly what each action does.

## 12.4 Duplicate generation protection

Ensure that the same scheduled occurrence cannot accidentally be generated multiple times.

Use the existing recurrence data model and generation logic.

Where appropriate, implement an occurrence identity or equivalent idempotency protection.

Make server-side validation authoritative.

## 12.5 Do not add an unrequested scheduler

The application currently supports manually executing recurring transaction rules.

Do not introduce background scheduling merely to make the UI appear more advanced.

Do not state that money is automatically paid or that a bank transaction automatically takes place.

A recurring ledger rule and a payment execution system are different things.

If a future background scheduler is considered necessary, document it as a separate feature requiring deliberate infrastructure and reliability decisions.

---

# 13. FEATURE EIGHT — FINTRACK INTELLIGENCE

**Priority: Medium.**

Expand the existing deterministic insight engine.

Do not introduce AI models or external services.

Every insight must be based on actual transaction, budget, goal or recurring-rule data.

## 13.1 Types of insight

Implement useful observations such as:

### Spending increase

Compare spending in a category with the preceding equivalent period.

Show:

- Current amount.
- Previous amount.
- Difference.
- Percentage change.
- Comparison dates.

### Budget risk

Use the budget projection to identify potential overspending.

### Spending concentration

Identify which categories account for the largest share of total expenses.

### Unusual individual expense

Identify a potentially unusual transaction using the user's previous category spending history.

Use adequate historical data before showing an unusual-spending warning.

Use transparent and documented statistical rules.

Avoid claiming that a transaction is fraudulent or incorrect.

### Recurring expense overview

Summarise upcoming recurring rules and planned ledger entries.

### Savings goal progress

Show whether goal contributions are keeping pace with the target date.

## 13.2 Insight presentation

Every insight should answer four questions:

1. What happened?
2. What numerical information supports it?
3. Why is it relevant?
4. What can the user do next?

Include a relevant action.

Examples:

- Explore Shopping transactions.
- Review Dining budget.
- View savings goal.
- Inspect upcoming recurring rules.

Clicking the action must open the correct destination with relevant context.

## 13.3 Insufficient data

Do not create confident observations from tiny or incomplete samples.

For unusual expense detection, establish a minimum historical transaction count.

Use robust, documented comparison logic such as a category median rather than relying entirely on averages distorted by previous large transactions.

For spending increase, avoid showing a meaningful percentage when the comparison baseline is zero.

Show an understandable insufficient-history message.

## 13.4 Dismissal

Allow users to dismiss insights.

Ensure dismissal does not permanently hide genuinely new observations.

Prefer user-scoped persistence if the existing architecture supports it safely.

If a new database model is not justified, use a user-scoped local preference with deterministic insight identifiers.

## 13.5 Naming and trust

Call this feature rules-based FinTrack Intelligence.

Do not describe it as machine learning, generative AI or AI financial advice.

The value comes from accurate calculations and useful explanations.

---

# 14. FEATURE NINE — CSV IMPORT AND EXPORT 2.0

**Priority: Medium.**

CSV is an important way to reduce manual financial entry.

Improve the entire import process.

## 14.1 Import entry point

Make Import accessible from:

- Dashboard quick actions.
- Transactions page.
- A clearly discoverable utility action.

Do not hide it inside a secondary menu where users will not find it.

## 14.2 Import flow

Use a clear, guided workflow.

### Step 1 — Select file

Allow CSV selection and, where supported, drag-and-drop.

Validate file type and size.

### Step 2 — Column mapping

Allow columns to be mapped to:

- Date.
- Amount.
- Type.
- Description.
- Category.
- Payment method.
- Notes.

Detect common column names when possible.

Do not assume every uploaded CSV follows the same format.

### Step 3 — Preview

Show parsed rows before saving.

Include:

- Valid rows.
- Invalid rows.
- Potential duplicates.
- Missing required information.

### Step 4 — Resolve errors

Explain exactly why each invalid row cannot be imported.

Allow safe correction where practical.

### Step 5 — Import

Show:

- Successfully imported count.
- Skipped duplicate count.
- Failed count.
- Total imported income.
- Total imported expenses.

## 14.3 Import reliability

Preserve the existing duplicate detection and import fingerprint approach if implemented.

Ensure retries do not create duplicated financial records.

Do not let a partially failed import be described as fully successful.

Preserve CSV formula-injection safeguards during export.

## 14.4 CSV template

Provide a downloadable sample template with supported columns and example rows.

Explain the required format.

---

# 15. FEATURE TEN — GLOBAL SEARCH AND COMMAND CENTRE

**Priority: Medium.**

Make the application easier to navigate.

## 15.1 Command palette

Implement an optional global command menu using the existing UI patterns.

Use an accessible keyboard shortcut such as Ctrl/Cmd + K, ensuring it does not conflict with existing shortcuts.

The command menu should support:

- Open Dashboard.
- Open Transactions.
- Open Analytics.
- Open Budgets.
- Open Goals.
- Open Insights.
- Add Expense.
- Add Income.
- Import CSV.
- Create Goal.
- Open Settings.

Every action must navigate or open the appropriate interface.

## 15.2 Search transactions

Provide quick transaction search.

Support searching useful fields such as:

- Description.
- Notes.
- Category.
- Payment method, where supported.

Debounce requests.

Avoid sending a backend request on every individual keystroke without control.

Show loading, empty and error states.

## 15.3 Accessibility

Support:

- Keyboard navigation.
- Escape to close.
- Enter to activate.
- Clear selected-item indication.
- Correct focus handling.

This feature should make navigation faster, not introduce another complicated screen.

---

# 16. FEATURE ELEVEN — MOBILE EXPERIENCE

**Priority: High.**

Responsive CSS alone does not guarantee good mobile usability.

Test real interaction flows at narrow viewport widths.

## 16.1 Quick Add

- Keep Add easily accessible.
- Use a bottom sheet or mobile-friendly panel.
- Prioritise amount, category and type.
- Use appropriate numeric input modes.
- Keep optional fields collapsed initially.
- Prevent the keyboard from covering essential actions.
- Ensure the Save button remains reachable.
- Use safe-area padding where required.

## 16.2 Transactions

- Use compact transaction cards rather than an unreadable desktop-style table.
- Make the amount and description easy to scan.
- Use an expandable filter panel.
- Retain all filtering capabilities.
- Make actions large enough to tap.
- Prevent horizontal overflow.

## 16.3 Analytics

- Make date selection usable on mobile.
- Use charts that adapt to available width.
- Keep tooltips accessible through taps.
- Avoid excessively dense axis labels.
- Make category drill-down targets easy to tap.
- Avoid forcing users to scroll horizontally through charts.

## 16.4 Budgets and Goals

- Use compact but informative cards.
- Display progress and remaining amounts clearly.
- Ensure action buttons are reachable.
- Do not hide important information behind hover-only interactions.

## 16.5 Accessibility

Aim for:

- Touch targets approximately 44 × 44 CSS pixels where practical.
- Sufficient text/background contrast.
- Proper heading hierarchy.
- Semantic controls.
- Visible keyboard focus.
- Useful labels for icon-only buttons.
- Screen-reader-friendly chart summaries.
- No reliance on colour alone to communicate financial status.

---

# 17. FEATURE TWELVE — SHARED UX QUALITY

Apply consistent UX improvements across the entire application.

## 17.1 Loading states

Use appropriate skeletons for:

- Dashboard summary.
- Analytics charts.
- Transaction lists.
- Budget cards.
- Goal cards.
- Insight panels.

Avoid flashing blank content during ordinary requests.

## 17.2 Empty states

Every module should explain what the user can do when no information is available.

Examples:

No transactions:

"Your ledger is empty. Add your first transaction to begin tracking your finances."

No budgets:

"Create a category budget to start monitoring your monthly spending."

No goals:

"Set a savings target and track your progress."

No analytics data:

"No transactions were recorded during this period. Try another date range or add a transaction."

Provide relevant action buttons.

## 17.3 Error handling

Do not show raw server errors to users.

Explain the problem in plain language.

Where appropriate, provide:

- Retry.
- Return to previous state.
- Correct the form.
- Contact support only when necessary.

Avoid losing entered information when a save request fails.

## 17.4 Form validation

Use inline validation.

Examples:

- Amount cannot be invalid.
- Category must be valid.
- Start date cannot be later than end date.
- Budget amounts must be valid.
- Goal target must be meaningful.
- Required fields must be present.

Backend validation remains authoritative.

## 17.5 Save actions

Prevent duplicate submission while a request is in progress.

Show a loading state on the relevant button.

Only show success after the server confirms success.

Where optimistic updates are used, implement proper rollback on failure.

## 17.6 Delete actions

Provide appropriate confirmation before destructive deletion.

Explain what will be deleted.

Do not make confirmation dialogs unnecessarily repetitive for harmless navigation.

## 17.7 Modal accessibility

Implement:

- Focus trapping where required.
- Escape behaviour.
- Focus restoration.
- Proper dialog semantics.
- Scroll locking.
- Mobile-friendly sizing.

---

# 18. FRONTEND ARCHITECTURE AND CODE QUALITY

The codebase should become easier to maintain as features expand.

Do not rewrite the entire application into a new architecture.

Refactor incrementally.

## 18.1 Component structure

Where appropriate, extract reusable components for:

- Global Quick Add.
- Quick Add form.
- Date range selector.
- Spending summary.
- Period comparison.
- Category breakdown.
- Spending calendar.
- Transaction filter bar.
- Filter summary.
- Budget progress.
- Goal progress.
- Insight card.
- CSV import steps.
- Empty states.
- Loading skeletons.
- Confirmation dialogs.

These are conceptual component responsibilities, not mandatory filenames.

Follow the naming and folder conventions already used in the repository.

## 18.2 Shared hooks and utilities

Where justified, introduce reusable logic for:

- Date ranges.
- Transaction filters.
- Currency formatting.
- Financial calculations.
- Quick Add state.
- API loading and error states.

Avoid duplicating date and currency calculations in many unrelated components.

Keep complex financial calculations out of large JSX blocks.

## 18.3 State management

Use the existing state-management pattern where possible.

Do not introduce an entire state-management library for a small feature.

Avoid:

- Unnecessary global state.
- Stale duplicated state.
- Excessive page refreshes.
- Inconsistent API caches.
- Multiple conflicting date-range states.
- Infinite request loops.

Keep URL state for filters and shareable selections when useful.

## 18.4 CSS quality

Reuse existing design tokens.

Avoid writing repeated CSS for identical components.

Use consistent breakpoints.

Avoid global selectors that unintentionally affect unrelated pages.

Keep the application visually coherent.

---

# 19. BACKEND AND API IMPLEMENTATION

The backend must support the redesigned frontend correctly.

Do not create frontend-only simulations of functionality that is supposed to be persistent.

## 19.1 Reuse existing APIs

Inspect existing routes before adding new ones.

The following are target capabilities, not instructions to blindly create duplicate endpoints.

### Analytics

- Overview for an arbitrary date range.
- Daily/weekly/monthly cash flow.
- Category breakdown.
- Previous-period comparison.
- Daily spending calendar.

### Transactions

- Advanced date filtering.
- Category filtering.
- Type filtering.
- Payment method filtering.
- Amount ranges.
- Search.
- Sorting.
- Pagination.
- All-record summaries.
- Bulk operations where supported.

### Budgets

- Create.
- Read.
- Update.
- Delete.
- Copy previous month's budgets safely.
- Calculate progress and projections.

### Goals

- Create.
- Read.
- Update.
- Archive or delete.
- Add contribution.
- View contribution history.
- Edit/correct contribution.

### Recurring

- Update rule.
- Pause/resume.
- Skip next occurrence.
- Manually generate a valid occurrence.
- Prevent duplicate generation.

Use the established REST conventions and response formats.

## 19.2 Query validation

Validate:

- Date strings.
- Date ordering.
- Amount limits.
- Category identifiers.
- Payment method values.
- Transaction types.
- Sort options.
- Pagination values.
- Search length.
- Bulk action limits.

Never accept arbitrary MongoDB operators or query structures from the client.

## 19.3 MongoDB aggregation

Use aggregation where it makes sense.

For filtered transaction totals, apply user filtering before aggregation.

Ensure that summary queries operate over all matching records, not just the pagination result.

Use sensible aggregation pipelines.

Avoid loading entire transaction histories into Node.js memory for calculations that MongoDB can safely perform.

## 19.4 Indexes

Inspect existing database indexes.

Consider indexes that support common queries involving:

- User ID.
- Transaction date.
- Transaction type.
- Category.
- Relevant compound filters.

Add indexes only after considering actual query patterns.

Do not blindly add numerous redundant indexes.

## 19.5 Schema evolution

If new fields are needed, maintain backward compatibility.

New fields should have safe defaults.

Existing users must not lose access to older records.

Do not require users to manually re-enter old data.

Do not introduce a destructive migration.

Document any required data compatibility behaviour.

---

# 20. DATA MODEL ADDITIONS — ONLY WHEN JUSTIFIED

Inspect existing schemas before adding fields.

Possible additions include:

## 20.1 Transaction tags

If the existing transaction model does not already support tags, consider:

- A normalised array of strings.
- Duplicate tag removal.
- Reasonable length limits.
- Safe filtering.
- Consistent display formatting.

Example conceptual structure:

```js
{
  tags: ["college", "food", "travel"]
}
```

Do not add unnecessary nested structures.

## 20.2 Transaction source

If useful for CSV imports:

```js
{
  source: "manual"
}
```

Possible sources:

- manual.
- csv.

Only add this if it genuinely improves import management or traceability.

## 20.3 Goal contribution history

If the existing goal schema does not adequately retain contribution history, introduce a safe structure for:

- Goal reference.
- Amount.
- Date.
- Note.
- Authenticated ownership where required by the data model.

Do not duplicate a contribution tracking system that already exists.

## 20.4 Insight dismissal

If persistent dismissal is required, use a safe per-user approach.

Avoid storing global dismissal state that could cause one user to hide an insight for everyone.

---

# 21. FINANCIAL CALCULATION RULES

These calculations must be implemented centrally and tested.

## 21.1 Expense total

Sum all expense transactions matching the selected user and date interval.

## 21.2 Income total

Sum all income transactions matching the selected user and date interval.

## 21.3 Net cash flow

Income minus expenses.

## 21.4 Average daily expenses

Expense total divided by the number of calendar days in the selected interval.

Include zero-activity dates.

## 21.5 Average transaction

Expense total divided by the number of matching expense transactions.

Return a sensible unavailable value if no expense transaction exists.

## 21.6 Percentage change

`((Current period amount - Previous period amount) / Previous period amount) * 100`

Handle a zero previous-period amount explicitly.

Do not display infinity or NaN.

## 21.7 Budget projection

`Current spending / Elapsed budget days * Total budget days`

Handle the first day of a month and incomplete data safely.

## 21.8 Savings goal progress

`Current saved amount / Target amount * 100`

Handle zero and completed goals safely.

## 21.9 Required contribution pace

Calculate remaining target amount divided by remaining contribution periods.

Clearly explain the calculation.

## 21.10 Category percentage

`Category expenses / Total expenses * 100`

If total expenses are zero, show a clear empty state.

All calculations must use integer minor units internally where appropriate.

---

# 22. TESTING AND ACCEPTANCE CRITERIA

Do not consider the redesign complete merely because the pages render.

Test the actual user workflows.

Use the existing testing stack first. Add new testing dependencies only if there is a compelling reason.

## 22.1 Quick Add tests

Verify:

- Add action exists on all authenticated pages.
- Expense can be recorded without navigating away.
- Income can be recorded without navigating away.
- Amount validation works.
- Category selection works.
- Payment method defaults work.
- Date defaults are correct.
- Repeat transaction pre-fills rather than submits.
- Save & Add Another works.
- Duplicate warning does not incorrectly block legitimate transactions.
- Undo operates on the correct transaction only.
- Failed saves do not show false success.
- Form state does not leak across users.

Acceptance target: a simple expense should be recordable in under 10 seconds during a usability test.

## 22.2 Analytics tests

Verify:

- Today.
- Yesterday.
- 7 days.
- 30 days.
- 90 days.
- Custom 17-day interval.
- Custom single-day interval.
- This month.
- Last month.
- Last 3 months.
- Year boundary.
- Leap year.
- Zero transaction range.
- Zero-income savings rate.
- Negative net cash flow.
- Period comparison.
- Different timezone settings.
- Zero-filled chart periods.
- Category totals.
- Calendar totals.
- Category drill-down.

Create or use deterministic test fixtures.

Make sure a 17-day range counts exactly 17 calendar days.

## 22.3 Transaction tests

Verify:

- Search.
- Date filter.
- Category filter.
- Type filter.
- Payment method filter.
- Minimum and maximum amount.
- Sorting.
- Pagination.
- All-result summaries.
- Bulk operations.
- URL state persistence.
- No cross-user data access.

## 22.4 Budget tests

Verify:

- Create.
- Edit.
- Delete.
- Remaining amount.
- Percentage used.
- Warning threshold.
- Budget projection.
- Month length.
- New-month behaviour.
- Copy previous month's budgets.
- Duplicate prevention.
- Transaction drill-down.

## 22.5 Goal tests

Verify:

- Create.
- Edit.
- Archive.
- Contribution creation.
- Contribution correction.
- Contribution history.
- Completion state.
- Required contribution estimate.
- Past target date.
- Zero remaining target.
- No double-counting of goal contributions as expenses.

## 22.6 Recurring tests

Verify:

- Weekly rule.
- Monthly rule.
- Yearly rule.
- Edit.
- Pause.
- Resume.
- Skip.
- Manual generation.
- Duplicate generation protection.
- No misleading claim of automatic payment.

## 22.7 CSV tests

Verify:

- Valid CSV import.
- Invalid date.
- Invalid amount.
- Missing columns.
- Duplicate rows.
- Import retry.
- Partial failure.
- Result summary.
- CSV export.
- Formula-injection protection.

## 22.8 Security and regression tests

Verify:

- Authentication still works.
- Protected endpoints still reject unauthenticated users.
- User A cannot retrieve User B's financial records.
- Users cannot modify another user's transaction IDs.
- Query parameters cannot bypass data scoping.
- Secrets are not exposed.
- Existing cookie and CORS behaviour remains intact.
- Existing features continue to work.

## 22.9 Responsive tests

Inspect the application at representative widths:

- 375px mobile.
- 390px mobile.
- 768px tablet.
- 1024px laptop.
- 1440px desktop.

Check for:

- Horizontal overflow.
- Overlapping buttons.
- Inaccessible modals.
- Truncated financial values.
- Unusable filters.
- Small touch targets.
- Broken chart labels.
- Forms hidden behind mobile keyboards.

---

# 23. PERFORMANCE AND RELIABILITY

Improve performance without unnecessary optimisation work.

- Avoid repeated API calls for identical date ranges.
- Debounce search input.
- Avoid excessive rerenders.
- Avoid loading every transaction into memory.
- Use database pagination.
- Use server aggregation for summaries.
- Avoid sending redundant requests after every small UI change.
- Preserve data isolation.
- Handle API failures gracefully.
- Use appropriate loading states.
- Avoid memory leaks from effects and subscriptions.
- Cancel stale requests where appropriate.

Do not introduce complex caching infrastructure.

A lightweight and correct solution is preferable.

---

# 24. DEPLOYMENT COMPATIBILITY

The existing deployment setup must remain compatible.

Preserve:

- Vercel frontend build configuration.
- Render backend startup configuration.
- Existing environment-variable conventions.
- Existing API base URL handling.
- Cookie configuration.
- CORS settings.
- MongoDB Atlas connectivity.

Do not hardcode `localhost` as the production API URL.

Do not change production secrets or environment variables.

Do not alter deployment configuration unless there is a verified technical reason.

**Do not deploy the application, push commits or modify remote GitHub branches.**

Your task is to make and validate local changes so that I can inspect them before deployment.

---

# 25. IMPLEMENTATION PRIORITY

Implement in this order because it maximises real user value.

## Priority 1 — Core usability

1. Global Quick Add.
2. Quick Expense and Income.
3. Recent categories and payment-method defaults.
4. Repeat previous transaction.
5. Duplicate warning.
6. Reliable save feedback and Undo.
7. Universal Analytics date selector.
8. Custom 17-day and arbitrary date ranges.
9. Dynamic spending totals.
10. Period comparison.
11. Category drill-down.

## Priority 2 — Data management

12. Advanced transaction filters.
13. Filtered all-record summaries.
14. Sorting and bulk actions.
15. Dashboard restructuring.
16. Spending calendar.
17. Better CSV import preview.

## Priority 3 — Financial control

18. Budget editing.
19. Budget projections.
20. Previous-month budget copying.
21. Goal contribution history.
22. Goal editing and archiving.
23. Recurring rule editing and skip controls.

## Priority 4 — Product intelligence and polish

24. Rules-based insights.
25. Insight drill-down.
26. Global command palette.
27. Improved empty states.
28. Mobile interaction improvements.
29. Accessibility.
30. Automated tests and performance refinements.

Do not leave Priority 1 features disconnected or merely mocked while spending time on decorative improvements.

---

# 26. DEFINITION OF DONE

The redesigned application is considered complete only when the following are true:

### Transaction experience

- A user can open Quick Add from any authenticated page.
- A user can record an ordinary expense without visiting Transactions.
- Smart defaults reduce repetitive typing.
- Recent transactions can be reused as templates.
- Save feedback is reliable.
- No duplicate or incorrect transaction is silently created.

### Analytics

- A user can inspect spending over any custom date range.
- A 17-day range calculates correctly.
- A 90-day range calculates correctly.
- Spending, income and cash flow update together.
- Previous-period comparisons are meaningful.
- Charts include zero-activity periods.
- Category drill-down works.

### Transaction ledger

- Advanced filtering works.
- Search works.
- Sorting works.
- Pagination works.
- Filtered totals include all matching records.
- Navigation preserves useful filters.

### Budgets and goals

- Budgets can be edited.
- Spending projections are understandable.
- Transactions contributing to budgets are accessible.
- Goals show contribution history.
- Contributions can be corrected safely.
- Goal progress estimates handle edge cases.

### Recurring and insights

- Recurring rules are understandable and editable.
- No background automation is falsely implied.
- Insights explain their supporting calculations.
- Insight actions lead to relevant records.

### General experience

- The visual identity is preserved and improved.
- Mobile experience is usable.
- Empty, loading, success and error states are consistent.
- Keyboard and accessibility behaviour are sensible.
- Existing functionality has not regressed.

### Engineering

- Frontend build passes.
- Backend validation passes.
- Relevant automated tests pass.
- Security mechanisms remain intact.
- No secrets are exposed.
- No production environment configuration is accidentally changed.

---

# 27. REQUIRED FINAL RESPONSE

When you finish implementation, do not simply say "Done."

Give me a clear engineering report containing:

## A. What changed

Explain the complete redesign in practical terms.

## B. Files modified and created

Group files by:

- Frontend.
- Backend.
- Database/models.
- Tests.
- Documentation.

Explain the purpose of each significant change.

## C. Features implemented

Separate:

- Fully implemented.
- Partially implemented.
- Deferred.

Do not claim a feature works if it is only a visual placeholder.

## D. API and database changes

List:

- Existing endpoints reused.
- Existing endpoints modified.
- New endpoints added.
- Schema additions.
- Index changes.
- Backward compatibility considerations.

## E. Validation results

Report the actual result of:

- Frontend build.
- Backend checks.
- Backend tests.
- Frontend tests, if available.
- Relevant financial calculation tests.

Clearly identify anything that could not be tested.

## F. Manual testing instructions

Give me an ordered checklist to verify the application locally:

1. Start the backend.
2. Start the frontend.
3. Log in.
4. Test Quick Add.
5. Test a custom 17-day analytics range.
6. Test 90-day analytics.
7. Test category drill-down.
8. Test transaction filtering and totals.
9. Test budgets.
10. Test savings goals.
11. Test recurring rules.
12. Test CSV import.
13. Test mobile layouts.

Use the actual commands from the repository, not invented scripts.

## G. Remaining problems

List every known blocker, incomplete feature, failed test and important assumption.

Do not hide errors.

## H. Deployment readiness

Explain what I need to check before I push changes to GitHub and allow Vercel/Render automatic deployment.

Do not commit or push on my behalf.

---

# FINAL INSTRUCTION

I want a substantial and coherent product upgrade, not a collection of disconnected UI tweaks.

Think carefully about how one feature connects to another.

For example:

- Quick Add must update the dashboard and analytics.
- Analytics categories must open filtered transactions.
- Transaction filters must produce accurate totals.
- Budget warnings must link to the underlying transactions.
- Goal contributions must update goal progress without corrupting expense totals.
- Recurring rule execution must not create duplicates.
- Insights must link to evidence.
- Date-range calculations must be consistent throughout the application.

Preserve the existing working product, improve the architecture where needed, and implement the redesign in the actual repository.

**Do not stop at analysis. Do not stop at a plan. Do not return a tutorial telling me how to code it. Make the code changes, integrate the features, run the checks, fix the problems and report honestly on the result.**

Build FinTrack 2.0 as a polished, reliable, everyday personal finance application while staying within the capabilities of the existing MERN stack.