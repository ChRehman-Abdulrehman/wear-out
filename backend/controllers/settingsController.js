const Settings = require('../models/Settings');

const PUBLIC_KEYS = ['deliveryCharge', 'freeShippingThreshold', 'saleBanner', 'homeImages'];

const HOME_IMAGE_KEYS = ['hero', 'newArrivals', 'shoes', 'shirts', 'unstitch', 'trousers', 'accessories'];

function sanitizeHomeImages(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out = {};
  for (const k of HOME_IMAGE_KEYS) {
    if (input[k] === undefined) continue;
    const v = String(input[k] || '').trim().slice(0, 1000);
    out[k] = v;
  }
  return out;
}

// Public — store settings the frontend needs
exports.publicSettings = async (req, res) => {
  try {
    const out = {};
    for (const k of PUBLIC_KEYS) {
      out[k] = await Settings.get(k, null);
    }
    // Fallbacks
    if (out.deliveryCharge === null || out.deliveryCharge === undefined) {
      out.deliveryCharge = Number(process.env.DELIVERY_CHARGE) || 200;
    }
    if (out.freeShippingThreshold === null || out.freeShippingThreshold === undefined) {
      out.freeShippingThreshold = 0; // 0 = disabled
    }
    if (out.homeImages === null || out.homeImages === undefined) out.homeImages = {};
    if (out.saleBanner === null || out.saleBanner === undefined) out.saleBanner = '';
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin get all
exports.adminGet = async (req, res) => {
  try {
    const out = {};
    for (const k of PUBLIC_KEYS) out[k] = await Settings.get(k, null);
    if (out.deliveryCharge === null || out.deliveryCharge === undefined) {
      out.deliveryCharge = Number(process.env.DELIVERY_CHARGE) || 200;
    }
    if (out.freeShippingThreshold === null || out.freeShippingThreshold === undefined) out.freeShippingThreshold = 0;
    if (out.saleBanner === null || out.saleBanner === undefined) out.saleBanner = '';
    if (out.homeImages === null || out.homeImages === undefined) out.homeImages = {};
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin set
exports.adminSet = async (req, res) => {
  try {
    const { deliveryCharge, freeShippingThreshold, saleBanner, homeImages } = req.body;
    if (deliveryCharge !== undefined) {
      const v = Number(deliveryCharge);
      if (!Number.isFinite(v) || v < 0) return res.status(400).json({ message: 'Invalid delivery charge' });
      await Settings.set('deliveryCharge', v);
    }
    if (freeShippingThreshold !== undefined) {
      const v = Number(freeShippingThreshold);
      if (!Number.isFinite(v) || v < 0) return res.status(400).json({ message: 'Invalid threshold' });
      await Settings.set('freeShippingThreshold', v);
    }
    if (saleBanner !== undefined) {
      await Settings.set('saleBanner', String(saleBanner).slice(0, 300));
    }
    if (homeImages !== undefined) {
      const clean = sanitizeHomeImages(homeImages);
      if (!clean) return res.status(400).json({ message: 'Invalid home images' });
      const existing = (await Settings.get('homeImages', null)) || {};
      const merged = { ...existing };
      for (const [k, v] of Object.entries(clean)) {
        if (v) merged[k] = v;
        else delete merged[k];
      }
      await Settings.set('homeImages', merged);
    }
    res.json({ message: 'Settings saved' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
