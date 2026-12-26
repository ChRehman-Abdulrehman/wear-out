const express = require('express');
const router = express.Router();
const { createCheckoutSession } = require('../services/payment.service');
const { publicFormLimiter } = require('../middleware/rateLimiter');
const { idempotency } = require('../middleware/idempotency');

router.post('/create-checkout', publicFormLimiter, idempotency({ scope: 'payments' }), async (req, res) => {
  try {
    const { orderId, successUrl, cancelUrl } = req.body;
    if (!orderId || typeof orderId !== 'string') {
      return res.status(400).json({ message: 'Order ID required' });
    }

    const result = await createCheckoutSession(orderId, successUrl, cancelUrl);
    res.json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Payment service unavailable'
      : err.message;
    res.status(status).json({ message });
  }
});

module.exports = router;
