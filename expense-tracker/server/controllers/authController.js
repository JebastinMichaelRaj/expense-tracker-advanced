const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { SUPPORTED_CURRENCIES } = User;
const { asString, HttpError } = require('../utils/helpers');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// @route  POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    // asString() makes sure we only ever work with text (blocks object/array tricks)
    const name = asString(req.body.name);
    const email = asString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || !password) throw new HttpError(400, 'Name, email, and password are all required');
    if (!EMAIL_REGEX.test(email)) throw new HttpError(400, 'Please provide a valid email address');
    if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');

    if (await User.findOne({ email })) throw new HttpError(409, 'Email is already registered');

    const user = await User.create({ name, email, password });
    res.status(201).json({ success: true, token: signToken(user._id), user });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const email = asString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) throw new HttpError(400, 'Email and password are required');

    const user = await User.findOne({ email }).select('+password');
    // Same message for "no such user" and "wrong password" so attackers can't discover which emails exist
    if (!user || !(await user.comparePassword(password))) {
      throw new HttpError(401, 'Invalid email or password');
    }

    res.status(200).json({ success: true, token: signToken(user._id), user });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/auth/me
exports.getProfile = async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
};

// @route  PUT /api/auth/me   body: { name?, currency?, monthlyBudget? }
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, currency, monthlyBudget } = req.body;
    const user = req.user;

    if (name !== undefined) {
      const clean = asString(name);
      if (!clean) throw new HttpError(400, 'Name cannot be empty');
      user.name = clean;
    }
    if (currency !== undefined) {
      if (!SUPPORTED_CURRENCIES.includes(currency)) throw new HttpError(400, 'Unsupported currency');
      user.currency = currency;
    }
    if (monthlyBudget !== undefined) {
      const budget = Number(monthlyBudget);
      if (!Number.isFinite(budget) || budget < 0) throw new HttpError(400, 'Monthly budget must be 0 or more');
      user.monthlyBudget = budget;
    }

    await user.save();
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/auth/password   body: { currentPassword, newPassword }
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      throw new HttpError(400, 'Current and new password are required');
    }
    if (newPassword.length < 8) throw new HttpError(400, 'New password must be at least 8 characters');

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      throw new HttpError(401, 'Current password is incorrect');
    }
    user.password = newPassword; // hashed automatically by the pre-save hook
    await user.save();
    res.status(200).json({ success: true, message: 'Password updated' });
  } catch (err) {
    next(err);
  }
};
