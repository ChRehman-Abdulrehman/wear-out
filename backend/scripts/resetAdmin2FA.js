require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');

const uri = process.env.MONGO_URI;
const email = process.argv[2] || process.env.ADMIN_EMAIL;

(async () => {
  if (!uri) throw new Error('MONGO_URI is required in backend/.env');
  if (!email) throw new Error('Provide admin email as argument or ADMIN_EMAIL in backend/.env');
  await mongoose.connect(uri);
  const admin = await Admin.findOneAndUpdate(
    { email },
    { $set: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorPendingSecret: null } },
    { new: true }
  );
  if (!admin) throw new Error(`Admin not found for ${email}`);
  console.log('2FA disabled for ->', admin.email);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
