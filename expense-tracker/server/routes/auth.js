const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { register, login, getProfile, updateProfile, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Only login/register are rate limited (brute-force protection).
// Before, /auth/me shared this limit, so simply refreshing the page ~50 times locked a user out.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again in a few minutes' },
});

router.post('/register', loginLimiter, register);
router.post('/login', loginLimiter, login);
router.get('/me', protect, getProfile);
router.put('/me', protect, updateProfile);
router.put('/password', protect, changePassword);

module.exports = router;
