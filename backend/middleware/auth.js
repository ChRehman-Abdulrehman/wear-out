const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { ADMIN_SESSION_COOKIE, getSessionToken } = require('../utils/cookies');

const protect = async (req, res, next) => {
  try {
    const token = getSessionToken(req, ADMIN_SESSION_COOKIE);
    if (!token) return res.status(401).json({ message: 'Not authorized' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    const admin = await Admin.findById(decoded.id).select('_id email');
    if (!admin) return res.status(401).json({ message: 'Not authorized' });
    req.admin = { id: admin._id.toString(), email: admin.email, role: 'admin' };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized' });
  }
};

module.exports = { protect };
