const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: null, select: false },
    twoFactorPendingSecret: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admin', adminSchema);
