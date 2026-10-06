# Project analysis & improvement log

**How this was checked:** I read every source file, ran the original build, then started the original API against a MongoDB-compatible database and probed it with real requests. After the rewrite I re-ran everything: **13 automated API tests** and **35 browser checks** (headless Chromium clicking through the real app) all pass.

> Honest limits: the database used for testing was FerretDB (a MongoDB-compatible server), not MongoDB Atlas itself — I only used standard `$match/$group/$sum` aggregation so it should behave the same on Atlas, but run `npm test` against your own database once. Google Fonts were blocked in my test environment, so screenshots used fallback fonts.

## A. Does the original work?

The original **builds and the happy path works** (register → login → add/edit/delete → charts). These problems were found:

### Bugs and security issues (confirmed by testing the original)

| # | Severity | Problem | Fix |
|---|---|---|---|
| 1 | 🔴 High | **Mass assignment:** `PUT /transactions/:id` did `Object.assign(transaction, req.body)`. A user could send `{ "user": "<other id>" }` and move their transaction into another person's account (tested: it worked). | Only whitelisted fields can be updated |
| 2 | 🟠 Medium | `/auth/me` shared the login rate limiter → refreshing the page ~46 times **locked users out** (tested) | Limiter only on login/register; separate general limiter |
| 3 | 🟠 Medium | Rate limiting behind Render/Vercel proxies sees every user as one IP (`trust proxy` missing) | `app.set('trust proxy', 1)` |
| 4 | 🟠 Medium | Charts used `limit: 500`, but the API silently caps at **100** → the 6-month chart was wrong for anyone with >100 transactions | New `/transactions/trends` endpoint (aggregation) |
| 5 | 🟡 Low | Bad input crashed with **HTTP 500**: `?from=abc`, `?month=abc`, login body `{"email":{"$gt":""}}`, `/transactions/not-an-id` | Input validation → clean 400 errors |
| 6 | 🟡 Low | Query values like `?type[$ne]=x` were passed straight into the DB filter | Only plain strings accepted; sort fields whitelisted |
| 7 | 🟡 Low | Profile accepted a negative budget / any currency text | Validated (budget ≥ 0, supported currencies) |
| 8 | 🟡 Low | Summary loaded **every** transaction into Node memory to add them up | MongoDB aggregation |
| 9 | 🟡 Low | Month boundaries used server-local time, stored dates are UTC | UTC everywhere |
| 10 | 🟡 Low | "To" date filter excluded the chosen day when time info existed | "To" = end of that day |
| 11 | ⚪ Info | README promised "search" but there was no text search | Added `?search=` (title + notes) |
| 12 | ⚪ Info | Stray empty folder literally named `{routes,controllers,models,middleware,config}`; no `.gitignore` (risk of publishing `.env` and 72 MB of `node_modules`) | Removed folder; added `.gitignore` files |

### Frontend bugs

| # | Problem | Fix |
|---|---|---|
| 13 | Form was **cleared before** the save succeeded — if the server failed, the user lost everything typed | Form stays open, shows the error, keeps input |
| 14 | Deleting the last row of the last page showed "No transactions yet" although earlier pages had data | Automatically goes to the previous page |
| 15 | Empty search results said "Add your first one above" (wrong message) | Separate "No matching results" state with *Clear filters* |
| 16 | A temporary network error **logged the user out** (token deleted on *any* failure) | Token removed only when the server answers 401; otherwise a "Can't reach server – Try again" screen |
| 17 | Expired token mid-session just showed a vague error | Swal "Session expired" + redirect to login |
| 18 | Every keystroke in the filter boxes fired an API call; late answers could overwrite newer ones | 350 ms debounce + "latest request wins" guard |
| 19 | Reports grid was fixed 2 columns → squashed on phones (README claimed responsive) | Responsive grid; table turns into cards on phones |
| 20 | Charts always showed `$` even for other currencies | Currency-aware formatting |
| 21 | Dates showed the **previous day** for users west of UTC (UTC midnight shown in local time) | Dates formatted in UTC; "today" uses the user's local date |
| 22 | Dark mode forgot its setting on reload and didn't apply to login pages | Saved in localStorage, applied before first paint, follows device setting |
| 23 | `currency` and `monthlyBudget` existed in the API but there was no way to set them; income/expense numbers appeared twice on the dashboard | Settings screen + budget card; dashboard de-duplicated |
| 24 | Blank screen while the (free-tier) server wakes up; unknown URLs showed a blank page | Loading screen with message; 404 page |
| 25 | README file names/paths were out of date (`.js` vs `.jsx`, `AuthContext.js`…) | New README |

## B. Features added ("advanced level")

Budget tracking with 80 % / 100 % warnings · search · sortable columns · page numbers + result counts · CSV export (respects filters, formula-injection safe) · 6-month trends endpoint · change password · currency & budget settings (9 currencies) · password-strength meter, confirm field, show/hide password · add/edit in a modal with Today/Yesterday shortcuts · skeleton loaders · seed script with demo data · automated tests · helmet security headers · env validation on startup · graceful errors for CORS, bad JSON, bad ids.

## C. Design / UX improvements

Sticky top bar · hero balance with savings rate and greeting · icon cards · coloured category icons (same colours in table and pie chart) · segmented Expense/Income switch · filter chips + collapsible advanced filters · friendly empty states · mobile card layout + floating **+** button · split-screen auth pages · dark mode that also themes charts, modals and pop-ups · visible keyboard focus, aria labels, table captions, `prefers-reduced-motion` · favicon and meta tags · JS bundle split into cached chunks (app code ≈ 12 KB gzip).

## D. SweetAlert2 usage map

| Where | Alert |
|---|---|
| Login / register success | toast "Welcome back, …" |
| Login / register / save / export / password errors | error modal |
| Add / edit / delete / settings / export | success toast |
| Delete | confirm modal (default focus = "Keep it") |
| Log out | confirm modal + toast |
| Expired session | info modal → login |
| Budget ≥ 80 % | warning toast |
| Budget exceeded | warning modal with amounts |

All defined in `client/services/alert.js`; user-typed text is HTML-escaped before being shown.

## E. Not done (suggested next steps)

- **Recurring transactions** are still only in the schema (needs a scheduled job such as `node-cron`).
- Password reset by email, and refresh tokens / httpOnly cookies instead of `localStorage` tokens (a stronger setup against XSS).
- Component tests on the frontend (Vitest + Testing Library).
- Moving client files into `src/` (optional, explained in the README).
