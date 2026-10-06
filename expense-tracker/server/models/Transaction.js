const mongoose = require('mongoose');

const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Investments', 'Other Income'];
const EXPENSE_CATEGORIES = ['Food', 'Shopping', 'Travel', 'Rent', 'Bills', 'Entertainment', 'Other Expense'];

const TransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title must be 100 characters or fewer'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      validate: {
        validator: (v) => typeof v === 'number' && v > 0,
        message: 'Amount must be a positive number',
      },
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    category: {
      type: String,
      required: true,
      validate: {
        validator: function (value) {
          const allowed = this.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
          return allowed.includes(value);
        },
        message: 'Category does not match transaction type',
      },
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      maxlength: [300, 'Notes must be 300 characters or fewer'],
      default: '',
    },
    recurring: {
      isRecurring: { type: Boolean, default: false },
      frequency: {
        type: String,
        enum: ['weekly', 'monthly', 'yearly', null],
        default: null,
      },
    },
  },
  { timestamps: true }
);

// Speeds up the most common query: "this user's transactions, newest first"
TransactionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Transaction', TransactionSchema);
module.exports.INCOME_CATEGORIES = INCOME_CATEGORIES;
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
