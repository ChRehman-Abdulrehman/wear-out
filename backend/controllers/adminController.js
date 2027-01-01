const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const twoFactor = require('../services/twoFactor');
const { hashPassword, verifyPassword } = require('../services/password.service');
const {
  setAdminSessionCookie,
  clearAdminSessionCookie,
} = require('../utils/cookies');

// Ensure a single admin exists, seeded from env on first boot.
exports.ensureAdminExists = async () => {
  const count = await Admin.countDocuments();
  if (count === 0) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required to seed the first admin');
    }
    const passwordHash = await hashPassword(password);
    await Admin.create({ email, passwordHash });
    console.log('Seeded default admin from environment.');
  }
};

const signAdminToken = (admin) =>
  jwt.sign({ id: admin._id, email: admin.email, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });

exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;
    const admin = await Admin.findOne({ email }).select('+twoFactorSecret');
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });

    const { valid, needsRehash } = await verifyPassword(password, admin.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    if (needsRehash) {
      admin.passwordHash = await hashPassword(password);
      await admin.save();
    }

    if (admin.twoFactorEnabled) {
      if (!admin.twoFactorSecret) {
        return res.status(500).json({ message: 'Two-factor authentication is misconfigured. Contact administrator.' });
      }
      const tempToken = jwt.sign({ id: admin._id, role: 'admin_2fa' }, process.env.JWT_SECRET, { expiresIn: '5m' });
      return res.json({ requires2FA: true, tempToken });
    }

    setAdminSessionCookie(res, signAdminToken(admin));
    res.json({ email: admin.email });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.loginVerify2FA = async (req, res) => {
  try {
    const { tempToken, code } = req.body;
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Verification expired. Please sign in again.' });
    }
    if (decoded.role !== 'admin_2fa') {
      return res.status(401).json({ message: 'Invalid verification request' });
    }
    const admin = await Admin.findById(decoded.id).select('+twoFactorSecret');
    if (!admin || !admin.twoFactorEnabled || !admin.twoFactorSecret) {
      return res.status(401).json({ message: 'Verification failed. Please sign in again.' });
    }
    if (!twoFactor.verifyCode(code, admin.twoFactorSecret)) {
      return res.status(401).json({ message: 'Invalid verification code' });
    }
    setAdminSessionCookie(res, signAdminToken(admin));
    res.json({ email: admin.email });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.logout = (req, res) => {
  clearAdminSessionCookie(res);
  res.json({ message: 'Logged out' });
};

exports.me = async (req, res) => {
  res.json({ email: req.admin.email });
};

exports.get2FAStatus = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    res.json({ enabled: !!admin.twoFactorEnabled });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.setup2FA = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select('email twoFactorEnabled +twoFactorSecret');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    if (admin.twoFactorEnabled) {
      return res.status(400).json({ message: 'Two-factor authentication is already enabled. Disable it first to reset.' });
    }
    const secret = twoFactor.generateSecret();
    admin.twoFactorPendingSecret = secret;
    await admin.save();
    const uri = twoFactor.otpauthUrl(admin.email, secret);
    const qrDataUrl = await twoFactor.generateQrDataUrl(uri);
    res.json({ secret, otpauthUrl: uri, qrDataUrl });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.enable2FA = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select('+twoFactorPendingSecret');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    if (admin.twoFactorEnabled) {
      return res.status(400).json({ message: 'Two-factor authentication is already enabled.' });
    }
    if (!admin.twoFactorPendingSecret) {
      return res.status(400).json({ message: 'Start 2FA setup first.' });
    }
    if (!twoFactor.verifyCode(req.body.code, admin.twoFactorPendingSecret)) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }
    admin.twoFactorSecret = admin.twoFactorPendingSecret;
    admin.twoFactorPendingSecret = null;
    admin.twoFactorEnabled = true;
    await admin.save();
    res.json({ enabled: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.disable2FA = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select('+twoFactorSecret +twoFactorPendingSecret');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    if (!admin.twoFactorEnabled) {
      return res.status(400).json({ message: 'Two-factor authentication is not enabled.' });
    }
    const { valid } = await verifyPassword(req.body.password, admin.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid password' });
    if (!twoFactor.verifyCode(req.body.code, admin.twoFactorSecret)) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }
    admin.twoFactorEnabled = false;
    admin.twoFactorSecret = null;
    admin.twoFactorPendingSecret = null;
    await admin.save();
    res.json({ enabled: false });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Public, safe config consumed by the frontend (no secrets).
exports.getPublicConfig = async (req, res) => {
  let deliveryCharge = Number(process.env.DELIVERY_CHARGE || 400);
  let freeShippingThreshold = 0;
  let homeImages = {};
  let siteBackground = { type: '', url: '', poster: '' };
  try {
    const Settings = require('../models/Settings');
    const d = await Settings.get('deliveryCharge', null);
    const t = await Settings.get('freeShippingThreshold', null);
    const hi = await Settings.get('homeImages', null);
    const bg = await Settings.get('siteBackground', null);
    if (d !== null && d !== undefined && Number.isFinite(Number(d))) deliveryCharge = Number(d);
    if (t !== null && t !== undefined && Number.isFinite(Number(t))) freeShippingThreshold = Number(t);
    if (hi && typeof hi === 'object' && !Array.isArray(hi)) homeImages = hi;
    if (bg && typeof bg === 'object' && !Array.isArray(bg)) {
      const safe = (v) => {
        const s = String(v || '').trim().slice(0, 1000);
        return /^(https?:\/\/|\/(?!\/))/i.test(s) ? s : '';
      };
      const url = safe(bg.url);
      siteBackground = {
        type: url && String(bg.type || '').toLowerCase() === 'video' ? 'video' : url ? 'image' : '',
        url,
        poster: safe(bg.poster),
      };
    }
  } catch (e) { /* settings optional */ }
  res.json({
    brand: 'Wear Out',
    tagline: 'WEAR YOUR CONFIDENCE',
    contact: {
      whatsapp: process.env.CONTACT_WHATSAPP || '',
      email: process.env.CONTACT_EMAIL || '',
      facebook: process.env.CONTACT_FACEBOOK || '',
      instagram: process.env.CONTACT_INSTAGRAM || '',
      whatsappCommunity: process.env.CONTACT_WHATSAPP_COMMUNITY || '',
    },
    deliveryCharge,
    freeShippingThreshold,
    homeImages,
    siteBackground,
    categories: [
      { name: 'Hoodies', comingSoon: false },
      { name: 'Trousers', comingSoon: false },
      { name: 'Caps', comingSoon: false },
      { name: 'Watches', comingSoon: true },
      { name: 'Accessories', comingSoon: true },
      { name: 'Shoes', comingSoon: true },
      { name: 'Herbals', comingSoon: false },
    ],
  });
};
