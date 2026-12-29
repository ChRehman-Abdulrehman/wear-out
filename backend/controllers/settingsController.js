const Settings = require('../models/Settings');

const PUBLIC_KEYS = ['deliveryCharge', 'freeShippingThreshold', 'saleBanner', 'homeImages', 'announcement', 'sideAnnouncement'];

const HOME_IMAGE_KEYS = ['hero', 'newArrivals', 'shoes', 'shirts', 'winterWear', 'unstitch', 'trousers', 'accessories'];

function sanitizeSideAnnouncement(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  return { image: String(input.image || '').trim().slice(0, 1000) };
}

function sanitizeAnnouncement(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const text = String(input.text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const page = String(input.page || '').trim().slice(0, 100);
  return { text, page };
}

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
      out.deliveryCharge = Number(process.env.DELIVERY_CHARGE) || 400;
    }
    if (out.freeShippingThreshold === null || out.freeShippingThreshold === undefined) {
      out.freeShippingThreshold = 0; // 0 = disabled
    }
    if (out.homeImages === null || out.homeImages === undefined) out.homeImages = {};
    if (out.saleBanner === null || out.saleBanner === undefined) out.saleBanner = '';
    if (out.announcement === null || out.announcement === undefined) out.announcement = { text: '', page: '' };
    if (out.sideAnnouncement === null || out.sideAnnouncement === undefined) out.sideAnnouncement = { image: '' };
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
      out.deliveryCharge = Number(process.env.DELIVERY_CHARGE) || 400;
    }
    if (out.freeShippingThreshold === null || out.freeShippingThreshold === undefined) out.freeShippingThreshold = 0;
    if (out.saleBanner === null || out.saleBanner === undefined) out.saleBanner = '';
    if (out.homeImages === null || out.homeImages === undefined) out.homeImages = {};
    if (out.announcement === null || out.announcement === undefined) out.announcement = { text: '', page: '' };
    if (out.sideAnnouncement === null || out.sideAnnouncement === undefined) out.sideAnnouncement = { image: '' };
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin set
exports.adminSet = async (req, res) => {
  try {
    const { deliveryCharge, freeShippingThreshold, saleBanner, homeImages, announcement, sideAnnouncement } = req.body;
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
    if (announcement !== undefined) {
      const clean = sanitizeAnnouncement(announcement);
      if (!clean) return res.status(400).json({ message: 'Invalid announcement' });
      await Settings.set('announcement', clean);
    }
    if (sideAnnouncement !== undefined) {
      const clean = sanitizeSideAnnouncement(sideAnnouncement);
      if (!clean) return res.status(400).json({ message: 'Invalid side announcement' });
      await Settings.set('sideAnnouncement', clean);
    }
    res.json({ message: 'Settings saved' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
