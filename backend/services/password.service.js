const argon2 = require('argon2');
const bcrypt = require('bcryptjs');

const ARGON2_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
});

const isArgon2idHash = (hash) => typeof hash === 'string' && hash.startsWith('$argon2id$');
const isBcryptHash = (hash) => typeof hash === 'string' && /^\$2[abxy]\$\d{2}\$/.test(hash);

async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password is required');
  }
  return argon2.hash(password, ARGON2_OPTIONS);
}

async function verifyPassword(password, hash) {
  if (typeof password !== 'string' || typeof hash !== 'string' || !hash) {
    return { valid: false, needsRehash: false };
  }

  if (isBcryptHash(hash)) {
    const valid = await bcrypt.compare(password, hash).catch(() => false);
    return { valid, needsRehash: valid };
  }

  if (hash.startsWith('$argon2')) {
    const valid = await argon2.verify(hash, password).catch(() => false);
    return { valid, needsRehash: valid && !isArgon2idHash(hash) };
  }

  return { valid: false, needsRehash: false };
}

module.exports = {
  ARGON2_OPTIONS,
  hashPassword,
  verifyPassword,
  isArgon2idHash,
  isBcryptHash,
};
