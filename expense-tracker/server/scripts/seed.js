// Creates a demo account with ~4 months of realistic transactions, so you can see the charts working.
//   npm run seed
//   Login:  demo@ledger.app  /  demo12345
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

const DEMO_EMAIL = 'demo@ledger.app';

const monthsAgo = (n, day) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, day));
};

async function run() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in .env');
  await mongoose.connect(process.env.MONGO_URI);

  await User.deleteOne({ email: DEMO_EMAIL });
  const user = await User.create({
    name: 'Demo Student',
    email: DEMO_EMAIL,
    password: 'demo12345',
    currency: 'INR',
    monthlyBudget: 25000,
  });
  await Transaction.deleteMany({ user: user._id });

  const rows = [];
  for (let m = 3; m >= 0; m--) {
    rows.push(
      { title: 'Monthly stipend', amount: 30000, type: 'income', category: 'Salary', date: monthsAgo(m, 1) },
      { title: 'Freelance logo work', amount: 4000 + m * 500, type: 'income', category: 'Freelancing', date: monthsAgo(m, 12) },
      { title: 'Room rent', amount: 8000, type: 'expense', category: 'Rent', date: monthsAgo(m, 2) },
      { title: 'Groceries', amount: 3200 + m * 150, type: 'expense', category: 'Food', date: monthsAgo(m, 6) },
      { title: 'Restaurant dinner', amount: 900 + m * 100, type: 'expense', category: 'Food', date: monthsAgo(m, 15) },
      { title: 'Electricity bill', amount: 1100, type: 'expense', category: 'Bills', date: monthsAgo(m, 8) },
      { title: 'Mobile recharge', amount: 399, type: 'expense', category: 'Bills', date: monthsAgo(m, 10) },
      { title: 'Bus pass', amount: 750, type: 'expense', category: 'Travel', date: monthsAgo(m, 4) },
      { title: 'Movie night', amount: 600, type: 'expense', category: 'Entertainment', date: monthsAgo(m, 20) },
      { title: 'New headphones', amount: m === 0 ? 4999 : 1800, type: 'expense', category: 'Shopping', date: monthsAgo(m, 18) }
    );
  }
  // Keep the dataset in the past/present only
  const valid = rows.filter((r) => r.date <= new Date());
  await Transaction.insertMany(valid.map((r) => ({ ...r, user: user._id })));

  console.log(`Seeded ${valid.length} transactions for ${DEMO_EMAIL} (password: demo12345)`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
