const ADMIN_SESSION_COOKIE = 'wearout_admin_session';
const SELLER_SESSION_COOKIE = 'wearout_seller_session';
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const SELLER_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
});

const parseCookies = (req) => {
  const header = req.headers?.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      cookies[name] = part.slice(index + 1).trim();
    }
  }
  return cookies;
};

const getCookie = (req, name) => parseCookies(req)[name] || null;

const getBearerToken = (req) => {
  const header = req.headers?.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

const getSessionToken = (req, cookieName) => getCookie(req, cookieName) || getBearerToken(req);

const setSessionCookie = (res, name, token, maxAge) => {
  res.cookie(name, token, { ...cookieOptions(), maxAge });
};

const setAdminSessionCookie = (res, token) =>
  setSessionCookie(res, ADMIN_SESSION_COOKIE, token, ADMIN_SESSION_MS);

const setSellerSessionCookie = (res, token) =>
  setSessionCookie(res, SELLER_SESSION_COOKIE, token, SELLER_SESSION_MS);

const clearSessionCookie = (res, name) => {
  res.clearCookie(name, cookieOptions());
};

const clearAdminSessionCookie = (res) => clearSessionCookie(res, ADMIN_SESSION_COOKIE);
const clearSellerSessionCookie = (res) => clearSessionCookie(res, SELLER_SESSION_COOKIE);

module.exports = {
  ADMIN_SESSION_COOKIE,
  SELLER_SESSION_COOKIE,
  ADMIN_SESSION_MS,
  SELLER_SESSION_MS,
  parseCookies,
  getCookie,
  getBearerToken,
  getSessionToken,
  setSessionCookie,
  setAdminSessionCookie,
  setSellerSessionCookie,
  clearSessionCookie,
  clearAdminSessionCookie,
  clearSellerSessionCookie,
};
