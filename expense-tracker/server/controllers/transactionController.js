const Transaction = require('../models/Transaction');
const { escapeRegex, parseDate, endOfDay, asString, monthRange, HttpError } = require('../utils/helpers');

// Only these fields may be written by the client.
// (Fixes a security bug: before, `Object.assign(transaction, req.body)` let a user overwrite `user`!)
const WRITABLE_FIELDS = ['title', 'amount', 'type', 'category', 'date', 'notes', 'recurring'];
const SORT_FIELDS = ['date', 'amount', 'title', 'createdAt'];

const pick = (obj, fields) =>
  fields.reduce((acc, f) => (obj[f] !== undefined ? { ...acc, [f]: obj[f] } : acc), {});

// Builds the MongoDB filter from the query string. Used by BOTH the list and the CSV export,
// so "what you filter is what you export".
function buildFilter(userId, q) {
  const filter = { user: userId };

  const type = asString(q.type);
  if (type) {
    if (!['income', 'expense'].includes(type)) throw new HttpError(400, 'type must be "income" or "expense"');
    filter.type = type;
  }

  const category = asString(q.category);
  if (category) filter.category = category;

  const from = asString(q.from);
  const to = asString(q.to);
  if (from || to) {
    filter.date = {};
    if (from) {
      const d = parseDate(from);
      if (!d) throw new HttpError(400, '"from" is not a valid date');
      filter.date.$gte = d;
    }
    if (to) {
      const d = endOfDay(to);
      if (!d) throw new HttpError(400, '"to" is not a valid date');
      filter.date.$lte = d;
    }
  }

  const minAmount = asString(q.minAmount);
  const maxAmount = asString(q.maxAmount);
  if (minAmount || maxAmount) {
    filter.amount = {};
    if (minAmount) {
      if (Number.isNaN(Number(minAmount))) throw new HttpError(400, 'minAmount must be a number');
      filter.amount.$gte = Number(minAmount);
    }
    if (maxAmount) {
      if (Number.isNaN(Number(maxAmount))) throw new HttpError(400, 'maxAmount must be a number');
      filter.amount.$lte = Number(maxAmount);
    }
  }

  // NEW: keyword search in title or notes (case-insensitive)
  const search = asString(q.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search.slice(0, 80)), 'i');
    filter.$or = [{ title: rx }, { notes: rx }];
  }

  return filter;
}

// "-date" -> { date: -1, _id: -1 }.  Only whitelisted fields are allowed.
// The extra _id sort keeps pagination stable when many rows share the same date.
function buildSort(sortParam) {
  const raw = asString(sortParam) || '-date';
  const desc = raw.startsWith('-');
  const field = desc ? raw.slice(1) : raw;
  if (!SORT_FIELDS.includes(field)) throw new HttpError(400, `Cannot sort by "${field}"`);
  return { [field]: desc ? -1 : 1, _id: desc ? -1 : 1 };
}

// @route  GET /api/transactions
// ?type=&category=&from=&to=&minAmount=&maxAmount=&search=&page=1&limit=10&sort=-date
exports.getTransactions = async (req, res, next) => {
  try {
    const filter = buildFilter(req.user._id, req.query);
    const sort = buildSort(req.query.sort);

    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sort)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Transaction.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      data: transactions,
    });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/transactions
exports.createTransaction = async (req, res, next) => {
  try {
    const body = pick(req.body, WRITABLE_FIELDS);

    if (!body.title || body.amount === undefined || !body.type || !body.category) {
      throw new HttpError(400, 'title, amount, type, and category are required');
    }
    if (!Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0) {
      throw new HttpError(400, 'Amount must be a positive number');
    }
    body.amount = Number(body.amount);
    if (body.date && !parseDate(String(body.date))) throw new HttpError(400, 'Date is not valid');

    const transaction = await Transaction.create({ ...body, user: req.user._id, date: body.date || Date.now() });
    res.status(201).json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/transactions/:id
exports.updateTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
    if (!transaction) throw new HttpError(404, 'Transaction not found');

    const updates = pick(req.body, WRITABLE_FIELDS);
    if (updates.amount !== undefined) {
      if (!Number.isFinite(Number(updates.amount)) || Number(updates.amount) <= 0) {
        throw new HttpError(400, 'Amount must be a positive number');
      }
      updates.amount = Number(updates.amount);
    }
    if (updates.date && !parseDate(String(updates.date))) throw new HttpError(400, 'Date is not valid');

    transaction.set(updates);
    await transaction.save(); // runs the schema validators (including category <-> type check)

    res.status(200).json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!transaction) throw new HttpError(404, 'Transaction not found');
    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/transactions/summary   (optional ?month=YYYY-MM)
// Uses a MongoDB aggregation, so the database does the math instead of loading every row into Node.
exports.getSummary = async (req, res, next) => {
  try {
    const match = { user: req.user._id };

    if (req.query.month !== undefined) {
      const range = monthRange(req.query.month);
      if (!range) throw new HttpError(400, 'month must look like 2026-10');
      match.date = { $gte: range.start, $lt: range.end };
    }

    const rows = await Transaction.aggregate([
      { $match: match },
      { $group: { _id: { type: '$type', category: '$category' }, amount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    let count = 0;
    const expenseRows = [];
    rows.forEach((r) => {
      count += r.count;
      if (r._id.type === 'income') totalIncome += r.amount;
      else {
        totalExpenses += r.amount;
        expenseRows.push({ category: r._id.category, amount: r.amount });
      }
    });

    const categoryBreakdown = expenseRows
      .map((r) => ({
        ...r,
        percentage: totalExpenses > 0 ? Number(((r.amount / totalExpenses) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const balance = totalIncome - totalExpenses;
    res.status(200).json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        balance,
        savings: balance,
        // % of income you kept (can be negative if you spent more than you earned)
        savingsRate: totalIncome > 0 ? Number(((balance / totalIncome) * 100).toFixed(1)) : 0,
        transactionCount: count,
        categoryBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/transactions/trends?months=6
// Income vs expenses for each of the last N months (months with no data are filled with 0).
// Replaces the old approach of downloading 500 transactions to the browser (the API silently capped it at 100!).
exports.getTrends = async (req, res, next) => {
  try {
    const months = Math.min(24, Math.max(1, parseInt(req.query.months, 10) || 6));
    const now = new Date();

    // One small aggregation per month, all run in parallel.
    // (Simple to read, and uses the { user, date } index.)
    const jobs = [];
    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
      jobs.push(
        Transaction.aggregate([
          { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
          { $group: { _id: '$type', total: { $sum: '$amount' } } },
        ]).then((rows) => {
          const sum = (type) => rows.find((r) => r._id === type)?.total || 0;
          const label = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`;
          return { month: label, income: sum('income'), expenses: sum('expense') };
        })
      );
    }
    const data = await Promise.all(jobs);

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/transactions/export   (same filters as the list)
// Downloads a CSV file you can open in Excel / Google Sheets.
exports.exportCsv = async (req, res, next) => {
  try {
    const filter = buildFilter(req.user._id, req.query);
    const rows = await Transaction.find(filter).sort(buildSort(req.query.sort)).limit(10000).lean();

    // CSV rules: wrap in quotes, double any quotes inside.
    // Also stop "CSV injection": a cell starting with = + - @ could run as a formula in Excel.
    const cell = (value) => {
      let text = value === undefined || value === null ? '' : String(value);
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const lines = [['Date', 'Title', 'Type', 'Category', 'Amount', 'Notes'].join(',')];
    rows.forEach((t) =>
      lines.push(
        [t.date.toISOString().slice(0, 10), t.title, t.type, t.category, t.amount.toFixed(2), t.notes].map(cell).join(',')
      )
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.status(200).send('\uFEFF' + lines.join('\r\n')); // BOM so Excel reads UTF-8 (e.g. ₹) correctly
  } catch (err) {
    next(err);
  }
};
