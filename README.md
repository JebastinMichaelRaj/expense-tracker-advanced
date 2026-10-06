# 📒 Ledger — Expense Tracker (MERN)

A full-stack web app to record income and expenses, see where your money goes, and stay inside a monthly budget.
This README is written for **students**: it explains what every part does, how the parts talk to each other, and how to run, test and extend the project.

---

## 1. What will I learn from this project?

| Topic | Where to look |
|---|---|
| Building a **REST API** with Express | `server/routes`, `server/controllers` |
| Storing data with **MongoDB + Mongoose** | `server/models` |
| **Login system**: password hashing (bcrypt) + tokens (JWT) | `server/controllers/authController.js`, `server/middleware/auth.js` |
| **React**: components, state, effects, context, routing | `client/pages`, `client/components`, `client/services/AuthContext.jsx` |
| Calling an API from React (`fetch`) | `client/services/api.js` |
| **Charts** with Recharts | `client/charts` |
| User-friendly **pop-ups with SweetAlert2** | `client/services/alert.js` |
| Writing **automated tests** | `server/tests/api.test.js` |
| Basic **web security** | section 11 |
| **Deployment** (Atlas + Render + Vercel) | section 14 |

## 2. Tech stack (and why)

| Layer | Tool | Why it is used |
|---|---|---|
| Frontend | **React 18 + Vite** | React builds the UI from small components; Vite starts instantly and rebuilds fast |
| Routing | **React Router** | Lets one page app have `/login`, `/register`, `/` |
| Charts | **Recharts** | Simple chart components (pie, bar) |
| Pop-ups | **SweetAlert2 (swal)** | Beautiful alerts, confirmations and toasts with very little code |
| Backend | **Node.js + Express** | JavaScript on the server; Express handles URLs ("routes") |
| Database | **MongoDB + Mongoose** | Stores JSON-like documents; Mongoose adds schemas and validation |
| Auth | **JWT + bcryptjs** | JWT = proof of login; bcrypt = safe password storage |
| Security | **helmet, cors, express-rate-limit** | Safe HTTP headers, allowed origins, brute-force protection |

## 3. Features

- 🔐 Register / login / logout, change password, session-expiry handling
- ➕ Add, ✏️ edit, 🗑️ delete transactions (in a pop-up form)
- 📊 Dashboard: running balance, savings rate, income, expenses, this month's spending
- 🎯 **Monthly budget** with a progress bar and warnings at 80 % and 100 %
- 📈 Pie chart (spending by category) and bar chart (income vs expenses, last 6 months)
- 🔍 Search, filter by type / category / date range / amount range, sort by date or amount
- 📄 Pagination ("Showing 1–8 of 34")
- ⬇ Export your (filtered) transactions to a **CSV** file for Excel / Google Sheets
- 💱 9 currencies, formatted correctly (₹1,35,000.00 for INR, $135,000.00 for USD…)
- 🌙 Dark mode (remembered, follows your device the first time)
- 📱 Fully responsive: on phones the table becomes cards and a round **+** button appears
- ♿ Keyboard friendly, visible focus, screen-reader labels, reduced-motion support

## 4. Folder structure

```
expense-tracker/
├── client/                      ← FRONTEND (what the user sees)
│   ├── index.html               The single HTML page React fills in
│   ├── index.jsx                Starts React, applies the saved theme
│   ├── App.jsx                  The routes (/login, /register, /) + "PrivateRoute" guard
│   ├── App.css                  ALL styles (colours are CSS variables → easy dark mode)
│   ├── pages/
│   │   ├── Login.jsx, Register.jsx   Auth screens
│   │   ├── Dashboard.jsx             The main screen: loads data, owns the state
│   │   └── NotFound.jsx              404 page
│   ├── components/              Reusable UI pieces
│   │   ├── TopBar.jsx, AuthShell.jsx, Modal.jsx, PasswordInput.jsx
│   │   ├── SummaryCards.jsx     Income/expense cards + BudgetCard
│   │   ├── TransactionForm.jsx  The add/edit form
│   │   ├── TransactionList.jsx  Table + pagination + empty states
│   │   ├── Filters.jsx          Search box, type chips, advanced filters
│   │   └── SettingsModal.jsx    Name, currency, budget, password
│   ├── charts/                  CategoryPieChart.jsx, IncomeExpenseChart.jsx
│   └── services/                "Behind the scenes" code
│       ├── api.js               The ONLY file that calls the backend
│       ├── AuthContext.jsx      Who is logged in? (shared with every component)
│       ├── alert.js             ALL SweetAlert pop-ups
│       ├── constants.js         Categories, currencies, formatting helpers
│       ├── hooks.js             useDebounce
│       └── theme.js             Light/dark mode
│
└── server/                      ← BACKEND (the API + database)
    ├── server.js                Creates the app, adds middleware, mounts routes
    ├── config/db.js             Connects to MongoDB
    ├── models/                  User.js, Transaction.js  (the data "shape" + rules)
    ├── routes/                  auth.js, transactions.js (URL → controller function)
    ├── controllers/             authController.js, transactionController.js (the logic)
    ├── middleware/              auth.js (checks the token), errorHandler.js
    ├── utils/helpers.js         Small shared helpers (date parsing, search escaping)
    ├── scripts/seed.js          Creates a demo user with sample data
    └── tests/api.test.js        Automated API tests
```

> **Why aren't the client files inside a `src/` folder?** In a Vite project `index.html` is the entry point and it can live anywhere. Here everything sits next to it. If you prefer the usual layout, create `client/src`, move everything except `index.html`/`package.json`/`vite.config.js`/`.env*` into it, and change the script tag in `index.html` to `/src/index.jsx`.

## 5. How it all works (follow one click)

What happens when you press **"Add transaction"**:

```
 You fill the form  ──►  TransactionForm.jsx checks the input
                                   │
                                   ▼
                      Dashboard.handleSave()  calls  transactionApi.create()
                                   │            (services/api.js adds the token header)
                                   ▼
   HTTP  POST /api/transactions   +   Authorization: Bearer <token>
                                   │
                                   ▼  ───────────────  SERVER  ───────────────
           server.js  →  routes/transactions.js
                                   │
                          middleware/auth.js  ("protect")  verifies the token, finds the user
                                   │
                          transactionController.createTransaction
                             • copies ONLY allowed fields from the request
                             • validates amount, date
                                   │
                          models/Transaction.js  (Mongoose: validates category ↔ type)
                                   │
                                   ▼
                              MongoDB saves it
                                   │
   JSON { success: true, data }  ◄─┘
                                   │
                                   ▼  ───────────────  BROWSER  ──────────────
        Dashboard closes the modal, shows a green toast (SweetAlert),
        reloads the list + totals + charts  →  React re-renders the screen
```

## 6. Key ideas explained simply

**Password hashing (bcrypt).** We never store your password. We store a *hash* — a one-way scrambled version. On login we hash what you typed and compare. Even the developer can't read your password. (`models/User.js`)

**JWT (JSON Web Token).** After login the server gives the browser a signed token (like a wristband at an event). The browser sends it with every request. The server checks the signature, so it knows who you are without asking for the password again. Tokens expire (default 7 days). (`middleware/auth.js`)

**Middleware.** A function that runs *between* the request and your controller, e.g. "is this person logged in?". `router.use(protect)` puts that check in front of every transaction route.

**Schema / validation.** A Mongoose schema describes a document ("a transaction has a title, an amount > 0, …"). Invalid data is rejected before it reaches the database.

**REST API.** URLs + HTTP verbs: `GET` read, `POST` create, `PUT` update, `DELETE` remove.

**React state & effects.** `useState` remembers values (the list, the filters). `useEffect` runs code when something changes (e.g. "filters changed → load the list again").

**Context.** `AuthContext` shares "who is logged in" with every component without passing props down through every level.

**Debounce.** The search box waits until you stop typing for 350 ms before calling the API, so typing "coffee" makes 1 request, not 6. (`services/hooks.js`)

**Aggregation.** Totals are calculated *inside MongoDB* (`$group` + `$sum`), not by loading every row into Node. This stays fast with thousands of transactions.

## 7. SweetAlert2 (swal) — where and why

All pop-ups are defined in **`client/services/alert.js`**, so the app always speaks to the user the same way and the colours follow dark mode.

| Situation | Type | Why |
|---|---|---|
| Transaction added / updated / deleted, settings saved, CSV exported, welcome message | **Toast** (corner, auto-hides) | Quick "it worked" feedback that doesn't interrupt |
| Wrong password, failed save, failed export | **Error modal** | The user must read and acknowledge it |
| Before deleting a transaction | **Confirm modal** (default button = "Keep it") | Prevents accidental data loss — Enter will *not* delete |
| Log out | **Confirm modal** | Prevents accidental sign-out |
| Token expired while using the app | **Info modal** → redirects to login | Explains why the user was signed out |
| 80 % of budget used | **Warning toast** | Early warning |
| Budget exceeded | **Warning modal** with the amounts | Important financial information |

**Add your own** in two steps:

```js
// 1. services/alert.js
export const notify = { /* ... */ };          // already has success / error / info / warning

// 2. in any component
import { notify, showError } from '../services/alert';
notify.success('Saved!');
showError('Oops', 'Something went wrong');
```

> ⚠️ SweetAlert's `html:` option renders real HTML. If you put user-typed text in it, escape it first (see `escapeHtml` in `alert.js`), otherwise a title like `<img onerror=…>` could run code (XSS).

## 8. Run it on your computer

### Requirements
- **Node.js 18+** (`node -v`)
- A **MongoDB** database: either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (easiest) or MongoDB installed locally (`mongodb://127.0.0.1:27017/expense_tracker`)

### Step 1 — Backend
```bash
cd server
cp .env.example .env        # Windows: copy .env.example .env
# open .env and fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # → "Server running on port 5000"
```
Check it: open http://localhost:5000/api/health → `{"success":true,"message":"API is running"}`

| `.env` variable | Meaning |
|---|---|
| `MONGO_URI` | Your database connection string |
| `JWT_SECRET` | A long random text used to sign tokens. Make one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | How long a login lasts (e.g. `7d`) |
| `PORT` | Port of the API (default 5000) |
| `CLIENT_ORIGIN` | Address(es) of the frontend allowed to call the API, comma separated (e.g. `http://localhost:3000`) |

### Step 2 — Frontend (new terminal)
```bash
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # → http://localhost:3000
```

### Step 3 — Add demo data (optional but recommended)
```bash
cd server
npm run seed
```
Sign in with **demo@ledger.app / demo12345**: 4 months of sample data, so the charts are full right away.

### Run the tests
```bash
cd server
# the tests WIPE their database, so use a separate one whose name contains "test":
MONGO_URI_TEST=mongodb://127.0.0.1:27017/expense_tracker_test npm test
```
(On Windows PowerShell: `$env:MONGO_URI_TEST="mongodb://127.0.0.1:27017/expense_tracker_test"; npm test`)
13 tests check registration, login, filters, search, pagination, security rules, summary, CSV export and more.

## 9. Using the app

1. **Create an account** (password strength meter helps you pick a good one).
2. Press **+ Add transaction** (or the round **+** on phones). Choose Expense/Income, amount, title, category, date.
3. Open ⚙️ **Settings** → choose your currency and a **monthly budget**.
4. Watch the **budget card** change colour: green → amber (80 %) → red (over).
5. Use **search / filters / sorting** under *Transaction history*. Press **Export CSV** to download exactly what you filtered.
6. Switch 🌙 / ☀️ for dark / light mode.

## 10. API reference

Base URL: `/api`. Every error looks like `{ "success": false, "message": "…" }`.

### Auth
| Method | Route | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | Password ≥ 8 chars. Returns `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | Rate limited (30 / 15 min) |
| GET | `/auth/me` | — | Current user |
| PUT | `/auth/me` | `{ name?, currency?, monthlyBudget? }` | Currency must be supported; budget ≥ 0 |
| PUT | `/auth/password` | `{ currentPassword, newPassword }` | |

### Transactions (need `Authorization: Bearer <token>`)
| Method | Route | Notes |
|---|---|---|
| GET | `/transactions` | Query: `type`, `category`, `from`, `to`, `minAmount`, `maxAmount`, **`search`**, `page`, `limit` (max 100), `sort` (`date`, `amount`, `title`, `createdAt`; prefix `-` for descending) |
| POST | `/transactions` | `{ title, amount, type, category, date?, notes? }` |
| PUT | `/transactions/:id` | Only `title, amount, type, category, date, notes, recurring` can change |
| DELETE | `/transactions/:id` | |
| GET | `/transactions/summary` | Totals, balance, savings rate, category breakdown. Optional `?month=2026-10` |
| GET | `/transactions/trends` | Income vs expenses per month. `?months=6` (1–24) |
| GET | `/transactions/export` | CSV download. Same filters as the list |

Categories — Income: Salary, Freelancing, Investments, Other Income. Expense: Food, Shopping, Travel, Rent, Bills, Entertainment, Other Expense. A category must match the transaction's type.

## 11. Security — what protects this app

- Passwords are **hashed** (bcrypt); the hash is never sent in responses
- **JWT** required for all transaction routes; every query is filtered by the logged-in user, so nobody can read or change someone else's data
- Updates use a **whitelist of fields** (a user cannot overwrite the `user` field — this was a real hole in the first version; see `ANALYSIS.md`)
- Query/body values are checked to be plain **strings/numbers** (blocks `{ "$gt": "" }` style NoSQL tricks)
- Search text is **regex-escaped**; sort fields are **whitelisted**
- **helmet** (secure headers), **CORS** (only `CLIENT_ORIGIN`), **rate limiting** (stricter on login/register), 10 kb JSON body limit
- CSV export blocks **formula injection** (cells starting with `= + - @`)
- `.env` is in `.gitignore` — **never upload your `.env` or `node_modules` to GitHub**

## 12. Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| `Missing environment variable(s): MONGO_URI…` | You didn't create `server/.env` (copy `.env.example`) |
| `MongoDB connection error: ECONNREFUSED` | Local MongoDB isn't running, or wrong `MONGO_URI` |
| `bad auth` / `Authentication failed` | Wrong DB username/password in `MONGO_URI` (special characters in the password must be URL-encoded) |
| Atlas: `could not connect… IP not whitelisted` | Atlas → Network Access → add your IP (or `0.0.0.0/0` for learning) |
| Browser says **CORS** error / "origin not allowed" | `CLIENT_ORIGIN` in `server/.env` must exactly match the address in the browser, e.g. `http://localhost:3000` (restart the server after editing) |
| "Cannot reach the server" in the app | Backend isn't running, or `VITE_API_URL` is wrong (restart `npm run dev` after editing `client/.env`) |
| `EADDRINUSE: port 5000` | Another program uses the port; stop it or change `PORT` |
| Blank page after deploying to Vercel | `VITE_API_URL` not set in Vercel settings, or `vercel.json` missing |
| First request on Render takes ~30 s | Free tier "sleeps" when idle; the app shows a loading message while it wakes up |

## 13. Practice exercises (extend the project)

1. **Easy** — add a new category (change both `server/models/Transaction.js` and `client/services/constants.js`).
2. **Easy** — change the colours in `:root` inside `App.css` and see the whole app re-theme.
3. **Medium** — add a "Delete all my data" button in Settings (new route + a swal confirm that requires typing `DELETE`).
4. **Medium** — add an **Undo** to delete using a swal toast with a button.
5. **Medium** — make the budget **per category** (e.g. Food ≤ ₹5000).
6. **Hard** — implement **recurring transactions**. The schema already has `recurring.isRecurring` / `frequency`; you need a job (e.g. `node-cron`) that creates the next occurrence.
7. **Hard** — add "Forgot password" by email, or a receipt photo upload.
8. **Hard** — convert the client to **TypeScript**, or write React component tests with Vitest.

## 14. Deployment

**Database — MongoDB Atlas:** create a free cluster → add a database user → allow network access → copy the connection string.

**Backend — Render:** new *Web Service*, root directory `server`, build `npm install`, start `npm start`. Add the env vars from `.env.example` (`MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`). `render.yaml` is included.

**Frontend — Vercel:** import the repo, root directory `client`, framework **Vite**, build `npm run build`, output `dist`. Set `VITE_API_URL=https://your-api.onrender.com/api`. `vercel.json` makes page refreshes work for client-side routes.

Finally set the backend's `CLIENT_ORIGIN` to your Vercel URL so CORS allows it.

## 15. Glossary

- **API** — a set of URLs a program can call to get/send data
- **CORS** — browser rule that decides which websites may call your API
- **CRUD** — Create, Read, Update, Delete
- **Hash** — one-way scramble of a password
- **JWT** — signed login token
- **Middleware** — code that runs before your route handler
- **Mongoose** — library that adds schemas to MongoDB
- **Props** — inputs passed from a parent React component to a child
- **State** — data a React component remembers and re-renders on change
- **Toast** — small auto-hiding notification
- **XSS** — attack where malicious text runs as code in someone's browser

---
*Built as a learning project. Happy coding! 🚀*

<img width="1366" height="768" alt="Screenshot (237)" src="https://github.com/user-attachments/assets/f2a30c42-d03a-4ed9-afd3-efee9e1f5fa2" />
