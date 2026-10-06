// Integration tests: they start the real app and call the real API endpoints.
// Run with:  npm test      (needs a MongoDB you can write to - see MONGO_URI_TEST in .env.example)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_local_only';
process.env.CLIENT_ORIGIN = 'http://localhost:3000';
process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/expense_tracker_test';
if (!/test/i.test(new URL(process.env.MONGO_URI).pathname)) {
  throw new Error('Refusing to run: the test database name must contain "test" because it gets wiped.');
}

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../server');

let server;
let base;

async function call(path, { method = 'GET', body, token, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return res;
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const today = new Date().toISOString().slice(0, 10);
const thisMonth = today.slice(0, 7);
let alice;
let bob;

before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('register validates input and returns a token', async () => {
  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'A' } })).status, 400);
  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'A', email: 'bad', password: 'password1' } })).status, 400);
  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'A', email: 'a@t.com', password: 'short' } })).status, 400);

  const a = await call('/auth/register', { method: 'POST', body: { name: 'Alice', email: 'Alice@T.com', password: 'password1' } });
  assert.equal(a.status, 201);
  assert.ok(a.body.token);
  assert.equal(a.body.user.email, 'alice@t.com'); // lower-cased
  assert.equal(a.body.user.password, undefined); // hash never leaks
  alice = a.body.token;

  const b = await call('/auth/register', { method: 'POST', body: { name: 'Bob', email: 'bob@t.com', password: 'password1' } });
  bob = b.body.token;
  bob = { token: b.body.token, id: b.body.user._id };
  alice = { token: a.body.token, id: a.body.user._id };

  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'A2', email: 'alice@t.com', password: 'password1' } })).status, 409);
});

test('login works, wrong password and object payloads are rejected cleanly', async () => {
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: 'alice@t.com', password: 'password1' } })).status, 200);
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: 'alice@t.com', password: 'wrongpass' } })).status, 401);
  // used to crash with HTTP 500 (email.toLowerCase is not a function)
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: { $gt: '' }, password: 'x' } })).status, 400);
});

test('protected routes need a valid token', async () => {
  assert.equal((await call('/transactions')).status, 401);
  assert.equal((await call('/transactions', { token: 'garbage' })).status, 401);
});

test('create transactions + validation rules', async () => {
  const t = alice.token;
  const ok = await call('/transactions', { method: 'POST', token: t, body: { title: 'Salary', amount: 5000, type: 'income', category: 'Salary', date: today } });
  assert.equal(ok.status, 201);
  await call('/transactions', { method: 'POST', token: t, body: { title: 'Lunch at Cafe', amount: 12.5, type: 'expense', category: 'Food', date: today, notes: 'with team' } });
  await call('/transactions', { method: 'POST', token: t, body: { title: 'Bus ticket', amount: 3, type: 'expense', category: 'Travel', date: today } });

  assert.equal((await call('/transactions', { method: 'POST', token: t, body: { title: 'x', amount: -5, type: 'expense', category: 'Food' } })).status, 400);
  assert.equal((await call('/transactions', { method: 'POST', token: t, body: { title: 'x', amount: 'abc', type: 'expense', category: 'Food' } })).status, 400);
  assert.equal((await call('/transactions', { method: 'POST', token: t, body: { title: 'x', amount: 5, type: 'expense', category: 'Salary' } })).status, 400); // wrong category for type
  assert.equal((await call('/transactions', { method: 'POST', token: t, body: { title: 'x', amount: 5, type: 'expense', category: 'Food', date: 'nope' } })).status, 400);
});

test('list: filters, search, sorting, pagination, bad input -> 400 (not 500)', async () => {
  const t = alice.token;
  assert.equal((await call('/transactions?type=expense', { token: t })).body.total, 2);
  assert.equal((await call('/transactions?search=cafe', { token: t })).body.total, 1);
  assert.equal((await call('/transactions?search=team', { token: t })).body.total, 1); // searches notes too
  assert.equal((await call('/transactions?search=(', { token: t })).status, 200); // regex chars are escaped
  assert.equal((await call(`/transactions?from=${today}&to=${today}`, { token: t })).body.total, 3); // "to" includes the whole day
  assert.equal((await call('/transactions?minAmount=10', { token: t })).body.total, 2);

  const asc = await call('/transactions?sort=amount', { token: t });
  assert.deepEqual(asc.body.data.map((x) => x.amount), [3, 12.5, 5000]);

  const p = await call('/transactions?limit=2&page=2', { token: t });
  assert.equal(p.body.count, 1);
  assert.equal(p.body.pages, 2);

  assert.equal((await call('/transactions?from=notadate', { token: t })).status, 400);
  assert.equal((await call('/transactions?sort=password', { token: t })).status, 400);
  assert.equal((await call('/transactions?type=other', { token: t })).status, 400);
  assert.equal((await call('/transactions/not-an-id', { method: 'PUT', token: t, body: { title: 'x' } })).status, 400);
});

test('users cannot see or change each other\'s data (incl. the old mass-assignment hole)', async () => {
  const list = await call('/transactions', { token: alice.token });
  const id = list.body.data[0]._id;

  assert.equal((await call(`/transactions/${id}`, { method: 'PUT', token: bob.token, body: { title: 'hacked' } })).status, 404);
  assert.equal((await call(`/transactions/${id}`, { method: 'DELETE', token: bob.token })).status, 404);

  // Alice tries to push her transaction into Bob's account by sending `user`
  await call(`/transactions/${id}`, { method: 'PUT', token: alice.token, body: { user: bob.id, title: 'still mine' } });
  assert.equal((await call('/transactions', { token: bob.token })).body.total, 0);
  assert.equal((await call('/transactions', { token: alice.token })).body.total, 3);
});

test('update + delete', async () => {
  const list = await call('/transactions?search=still', { token: alice.token }); // renamed in the previous test
  const id = list.body.data[0]._id;
  const up = await call(`/transactions/${id}`, { method: 'PUT', token: alice.token, body: { amount: 4 } });
  assert.equal(up.body.data.amount, 4);
  // changing only the type leaves a category that no longer matches -> rejected
  assert.equal((await call(`/transactions/${id}`, { method: 'PUT', token: alice.token, body: { type: 'income' } })).status, 400);
  assert.equal((await call(`/transactions/${id}`, { method: 'DELETE', token: alice.token })).status, 200);
  assert.equal((await call(`/transactions/${id}`, { method: 'DELETE', token: alice.token })).status, 404);
});

test('summary (all time + month) and invalid month', async () => {
  const all = await call('/transactions/summary', { token: alice.token });
  assert.equal(all.body.data.totalIncome, 5000);
  assert.equal(all.body.data.totalExpenses, 12.5);
  assert.equal(all.body.data.balance, 4987.5);
  assert.equal(all.body.data.categoryBreakdown[0].category, 'Food');
  assert.equal(all.body.data.categoryBreakdown[0].percentage, 100);
  assert.equal(all.body.data.savingsRate, 99.8);

  const month = await call(`/transactions/summary?month=${thisMonth}`, { token: alice.token });
  assert.equal(month.body.data.totalExpenses, 12.5);
  assert.equal((await call('/transactions/summary?month=2020-01', { token: alice.token })).body.data.totalExpenses, 0);
  assert.equal((await call('/transactions/summary?month=abc', { token: alice.token })).status, 400);
});

test('trends returns one row per month, filled with zeros', async () => {
  const r = await call('/transactions/trends?months=6', { token: alice.token });
  assert.equal(r.body.data.length, 6);
  const last = r.body.data[5];
  assert.equal(last.month, thisMonth);
  assert.equal(last.income, 5000);
  assert.equal(last.expenses, 12.5);
  assert.equal(r.body.data[0].income, 0);
});

test('CSV export respects filters and blocks formula injection', async () => {
  await call('/transactions', { method: 'POST', token: alice.token, body: { title: '=HYPERLINK("evil")', amount: 1, type: 'expense', category: 'Other Expense', date: today } });
  const res = await call('/transactions/export?type=expense', { token: alice.token, raw: true });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  const text = await res.text();
  assert.match(text, /Date,Title,Type,Category,Amount,Notes/);
  assert.match(text, /Lunch at Cafe/);
  assert.doesNotMatch(text, /Salary/); // income was filtered out
  assert.match(text, /"'=HYPERLINK/); // neutralised
});

test('profile: update, validate, change password', async () => {
  const t = alice.token;
  const ok = await call('/auth/me', { method: 'PUT', token: t, body: { name: 'Alice B', currency: 'INR', monthlyBudget: 20000 } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.currency, 'INR');
  assert.equal((await call('/auth/me', { method: 'PUT', token: t, body: { monthlyBudget: -1 } })).status, 400);
  assert.equal((await call('/auth/me', { method: 'PUT', token: t, body: { currency: 'ZZZ' } })).status, 400);
  assert.equal((await call('/auth/me', { method: 'PUT', token: t, body: { name: '  ' } })).status, 400);

  assert.equal((await call('/auth/password', { method: 'PUT', token: t, body: { currentPassword: 'nope', newPassword: 'newpassword1' } })).status, 401);
  assert.equal((await call('/auth/password', { method: 'PUT', token: t, body: { currentPassword: 'password1', newPassword: 'short' } })).status, 400);
  assert.equal((await call('/auth/password', { method: 'PUT', token: t, body: { currentPassword: 'password1', newPassword: 'newpassword1' } })).status, 200);
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: 'alice@t.com', password: 'newpassword1' } })).status, 200);
});

test('/auth/me is NOT locked by the login rate limiter any more', async () => {
  for (let i = 0; i < 60; i++) {
    const r = await call('/auth/me', { token: alice.token });
    assert.equal(r.status, 200);
  }
});

test('unknown routes and bad JSON return JSON errors', async () => {
  assert.equal((await call('/nope')).status, 404);
  const res = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
  assert.equal(res.status, 400);
});
