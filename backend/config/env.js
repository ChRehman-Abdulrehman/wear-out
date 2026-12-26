const REQUIRED_ALWAYS = ['JWT_SECRET'];
const REQUIRED_PRODUCTION = [
  'MONGO_URI',
  'JWT_SECRET',
  'SHOPKEEPER_JWT_SECRET',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
];

function validateEnv() {
  const missingAlways = REQUIRED_ALWAYS.filter((key) => !process.env[key]);
  if (missingAlways.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missingAlways.join(', ')}`);
  }

  if (process.env.NODE_ENV === 'production') {
    const missing = REQUIRED_PRODUCTION.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      throw new Error(`Missing required production environment variable(s): ${missing.join(', ')}`);
    }
  } else if (!process.env.SHOPKEEPER_JWT_SECRET) {
    console.warn('SHOPKEEPER_JWT_SECRET is not set; using JWT_SECRET for local development only.');
  }
}

module.exports = { validateEnv };
