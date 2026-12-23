const { timingSafeEqual } = require('node:crypto');
const ApiError = require('../utils/api-error');
const {
  generateCsrfToken,
  getCsrfCookieName,
  getCsrfCookieOptions,
  parseCookies,
} = require('../utils/cookies');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;

function isValidCsrfFormat(value) {
  return typeof value === 'string' && CSRF_TOKEN_RE.test(value);
}

function tokensMatch(left, right) {
  if (!isValidCsrfFormat(left) || !isValidCsrfFormat(right)) return false;
  const leftBuf = Buffer.from(left, 'utf8');
  const rightBuf = Buffer.from(right, 'utf8');
  return leftBuf.length === rightBuf.length && timingSafeEqual(leftBuf, rightBuf);
}

function ensureCsrfTokenCookie(req, res, { rotate = false } = {}) {
  const cookieName = getCsrfCookieName();
  const cookies = parseCookies(req.headers.cookie);
  const existing = cookies[cookieName];

  if (!rotate && isValidCsrfFormat(existing)) {
    return existing;
  }

  const token = generateCsrfToken();
  res.cookie(cookieName, token, getCsrfCookieOptions());
  return token;
}

function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const secFetchSite = req.get('sec-fetch-site');
  if (typeof secFetchSite === 'string' && secFetchSite.trim().toLowerCase() === 'cross-site') {
    return next(new ApiError(403, 'CSRF_ORIGIN_DENIED', 'Cross-site requests are not allowed.'));
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[getCsrfCookieName()];
  const headerToken = req.get('x-csrf-token');

  if (!tokensMatch(cookieToken, headerToken)) {
    return next(new ApiError(403, 'CSRF_TOKEN_INVALID', 'Invalid or missing security token. Refresh the page and try again.'));
  }

  return next();
}

module.exports = {
  csrfProtection,
  ensureCsrfTokenCookie,
};
