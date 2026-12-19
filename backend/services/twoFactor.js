const { authenticator } = require('otplib');
const QRCode = require('qrcode');

const ISSUER = 'Wear Out Admin';

authenticator.options = { window: 1, step: 30 };

const generateSecret = () => authenticator.generateSecret(20);

const otpauthUrl = (email, secret) => authenticator.keyuri(email, ISSUER, secret);

const generateQrDataUrl = (uri) =>
  QRCode.toDataURL(uri, { errorCorrectionLevel: 'M', margin: 1, width: 240 });

const verifyCode = (code, secret) => {
  const token = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(token) || !secret) return false;
  try {
    return authenticator.check(token, secret);
  } catch {
    return false;
  }
};

module.exports = { generateSecret, otpauthUrl, generateQrDataUrl, verifyCode };
