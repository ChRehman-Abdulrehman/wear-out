const jwt = require('jsonwebtoken');
const Shopkeeper = require('../models/Shopkeeper');
const Admin = require('../models/Admin');
const {
  ADMIN_SESSION_COOKIE,
  SELLER_SESSION_COOKIE,
  getSessionToken,
} = require('../utils/cookies');

const getShopkeeperSecret = () => {
  if (process.env.SHOPKEEPER_JWT_SECRET) return process.env.SHOPKEEPER_JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SHOPKEEPER_JWT_SECRET environment variable is required in production');
  }
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET environment variable is required');
  return process.env.JWT_SECRET;
};

exports.shopkeeperSign = (shopkeeper) =>
  jwt.sign({ id: shopkeeper._id, role: 'shopkeeper' }, getShopkeeperSecret(), { expiresIn: '7d' });

exports.shopkeeperProtect = async (req, res, next) => {
  const token = getSessionToken(req, SELLER_SESSION_COOKIE);
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

  try {
    const decoded = jwt.verify(token, getShopkeeperSecret());
    if (decoded.role !== 'shopkeeper') {
      return res.status(403).json({ message: 'Not a shopkeeper account' });
    }

    const shopkeeper = await Shopkeeper.findById(decoded.id).select('-password');
    if (!shopkeeper) return res.status(401).json({ message: 'Shopkeeper not found' });
    if (shopkeeper.status !== 'approved') {
      return res.status(403).json({ message: 'Account not yet approved by admin' });
    }

    req.shopkeeper = shopkeeper;
    next();
  } catch {
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

exports.adminProtect = async (req, res, next) => {
  const token = getSessionToken(req, ADMIN_SESSION_COOKIE);
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Not an admin account' });
    }
    const admin = await Admin.findById(decoded.id).select('_id email');
    if (!admin) return res.status(401).json({ message: 'Not authorized' });
    req.admin = { id: admin._id.toString(), email: admin.email, role: 'admin' };
    next();
  } catch {
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
};
