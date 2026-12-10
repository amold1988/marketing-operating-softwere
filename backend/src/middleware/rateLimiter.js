const rateLimit = require('express-rate-limit');

exports.globalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  max:      Number(process.env.RATE_LIMIT_MAX) || 100,
  message:  { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message:  { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});
