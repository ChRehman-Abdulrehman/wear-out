const Order = require('../models/Order');
const { CircuitBreaker } = require('../utils/circuitBreaker');

let stripeClient = null;
const paymentBreaker = new CircuitBreaker('stripe', { failureThreshold: 5, cooldownMs: 30000 });

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key === 'sk_test_dummy') {
    const err = new Error('Online card payments are not configured');
    err.statusCode = 503;
    throw err;
  }
  if (!stripeClient) stripeClient = require('stripe')(key, { timeout: 15000, maxNetworkRetries: 1 });
  return stripeClient;
};

const allowedOrigins = () => {
  const configured = (process.env.FRONTEND_URL || 'https://wearout.shop,https://www.wearout.shop')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }
  return configured;
};

const safeRedirectUrl = (candidate, fallbackPath) => {
  const origins = allowedOrigins();
  try {
    const parsed = new URL(candidate);
    if (origins.includes(parsed.origin)) return parsed.toString();
  } catch {
    // Use the fallback below.
  }
  return `${origins[0]}${fallbackPath}`;
};

const createCheckoutSession = async (orderId, successUrl, cancelUrl) => {
  const stripe = getStripe();
  const order = await Order.findById(orderId).select('totalAmount deliveryCharge status reference');
  if (!order) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  if (order.status === 'Cancelled' || order.status === 'Returned') {
    const err = new Error('Order is not payable');
    err.statusCode = 400;
    throw err;
  }

  const amount = Math.round(
    ((Number(order.totalAmount) || 0) + (Number(order.deliveryCharge) || 0)) * 100
  );
  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error('Invalid order amount');
    err.statusCode = 400;
    throw err;
  }

  const session = await paymentBreaker.run(() => stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    client_reference_id: order._id.toString(),
    success_url: safeRedirectUrl(successUrl, '/payment-success'),
    cancel_url: safeRedirectUrl(cancelUrl, '/payment-cancel'),
    metadata: { orderId: order._id.toString(), reference: order.reference || '' },
    line_items: [{
      price_data: {
        currency: 'pkr',
        product_data: { name: `Wear Out Order ${order.reference || order._id}` },
        unit_amount: amount,
      },
      quantity: 1,
    }],
  }));

  return { sessionId: session.id, url: session.url };
};

module.exports = { createCheckoutSession };
