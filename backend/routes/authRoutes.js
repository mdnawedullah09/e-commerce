const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login } = require('../controllers/authController');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

// Register a customer and return a JWT immediately.
router.post('/register', authLimiter, register);
// Verify credentials and return a JWT immediately.
router.post('/login', authLimiter, login);

module.exports = router;
