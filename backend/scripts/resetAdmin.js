require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { hashPassword } = require('../services/password.service');

const uri = process.env.MONGO_URI;
const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

(async () => {
  if (!uri) throw new Error('MONGO_URI is required in backend/.env');
  if (!email) throw new Error('ADMIN_EMAIL is required in backend/.env');
  if (!password) throw new Error('ADMIN_PASSWORD is required in backend/.env');
  await mongoose.connect(uri);
  const passwordHash = await hashPassword(password);
  const admin = await Admin.findOneAndUpdate(
    { email },
    { passwordHash },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log('Admin ready ->', admin.email);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
