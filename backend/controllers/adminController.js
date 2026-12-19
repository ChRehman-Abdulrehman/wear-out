const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const twoFactor = require('../services/twoFactor');

// Ensure a single admin exists, seeded from env on first boot.
exports.ensureAdminExists = async () => {
  const count = await Admin.countDocuments();
  if (count === 0) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await Admin.create({ email: process.env.ADMIN_EMAIL, passwordHash: hash });
    console.log('Seeded default admin from environment.');
  }
};

const signAdminToken = (admin) =>
  jwt.sign({ id: admin._id, email: admin.email, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email }).select('+twoFactorSecret');
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });
    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });
    if (admin.twoFactorEnabled) {
      if (!admin.twoFactorSecret) {
        return res.status(500).json({ message: 'Two-factor authentication is misconfigured. Contact administrator.' });
      }
      const tempToken = jwt.sign({ id: admin._id, role: 'admin_2fa' }, process.env.JWT_SECRET, { expiresIn: '5m' });
      return res.json({ requires2FA: true, tempToken });
    }
    res.json({ token: signAdminToken(admin), email: admin.email });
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
    res.json({ token: signAdminToken(admin), email: admin.email });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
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
    const match = await bcrypt.compare(req.body.password, admin.passwordHash);
    if (!match) return res.status(401).json({ message: 'Invalid password' });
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
  try {
    const Settings = require('../models/Settings');
    const d = await Settings.get('deliveryCharge', null);
    const t = await Settings.get('freeShippingThreshold', null);
    const hi = await Settings.get('homeImages', null);
    if (d !== null && d !== undefined && Number.isFinite(Number(d))) deliveryCharge = Number(d);
    if (t !== null && t !== undefined && Number.isFinite(Number(t))) freeShippingThreshold = Number(t);
    if (hi && typeof hi === 'object' && !Array.isArray(hi)) homeImages = hi;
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
