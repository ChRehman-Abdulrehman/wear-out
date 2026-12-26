const rateLimit = require('express-rate-limit');

// Order submission: max 20 per 15 min per IP
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many orders submitted, please try again later.' },
});

// Review submission: max 10 per 15 min per IP
const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many reviews submitted, please try again later.' },
});

// Auth (signup): max 10 per 15 min per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts, please try again later.' },
});

// Admin login: max 5 failed attempts per 15 min per IP
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts, please try again later.' },
});

// Seller login: max 8 failed attempts per 15 min per IP
const sellerLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts, please try again later.' },
});

// Public forms / lookup endpoints: max 30 per 15 min per IP
const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please wait a few minutes and try again.' },
});

// Blog Google Docs import: max 5 per 15 min per IP
const blogImportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many Google Docs imports. Please wait a few minutes and try again.' },
});

module.exports = {
  orderLimiter,
  reviewLimiter,
  authLimiter,
  adminLoginLimiter,
  sellerLoginLimiter,
  publicFormLimiter,
  blogImportLimiter,
};
