const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Currencies the app supports (the client shows the same list in Settings)
const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'SGD', 'AED'];

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [60, 'Name must be 60 characters or fewer'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never returned by queries unless we ask: .select('+password')
    },
    currency: {
      type: String,
      enum: { values: SUPPORTED_CURRENCIES, message: 'Unsupported currency' },
      default: 'USD',
    },
    monthlyBudget: {
      type: Number,
      min: [0, 'Monthly budget cannot be negative'],
      default: 0, // 0 means "no budget set"
    },
  },
  { timestamps: true }
);

// Hash the password before saving (only when it was changed)
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never leak the password hash in JSON responses
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', UserSchema);
module.exports.SUPPORTED_CURRENCIES = SUPPORTED_CURRENCIES;
