const { randomBytes } = require('node:crypto');

const DEV_SESSION_COOKIE_NAME = 'gq_session';
const PROD_SESSION_COOKIE_NAME = '__Host-gq_session';
const DEV_CSRF_COOKIE_NAME = 'gq_csrf';
const PROD_CSRF_COOKIE_NAME = '__Host-gq_csrf';

const DURATION_UNITS_MS = Object.freeze({
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
});

function isProductionEnv() {
  return process.env.NODE_ENV === 'production';
}

function getSessionCookieName() {
  return isProductionEnv() ? PROD_SESSION_COOKIE_NAME : DEV_SESSION_COOKIE_NAME;
}

function getCsrfCookieName() {
  return isProductionEnv() ? PROD_CSRF_COOKIE_NAME : DEV_CSRF_COOKIE_NAME;
}

function parseDurationMs(value, fallbackMs) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return fallbackMs;
  if (/^\d+$/.test(raw)) return Number(raw) * 1000;

  const match = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)$/i.exec(raw);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = DURATION_UNITS_MS[match[2].toLowerCase()];
  if (!Number.isFinite(amount) || amount <= 0 || !unit) return fallbackMs;
  return Math.round(amount * unit);
}

function parseCookies(cookieHeader) {
  const cookies = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex <= 0) continue;
    const name = part.slice(0, separatorIndex).trim();
    if (!name) continue;
    let value = part.slice(separatorIndex + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return cookies;
}

function generateCsrfToken() {
  return randomBytes(32).toString('base64url');
}

function getSessionCookieOptions({ remember = false, maxAgeMs } = {}) {
  const base = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProductionEnv(),
    path: '/',
  };
  if (remember && Number.isFinite(maxAgeMs) && maxAgeMs > 0) {
    return { ...base, maxAge: maxAgeMs };
  }
  return base;
}

function getCsrfCookieOptions() {
  return {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProductionEnv(),
    path: '/',
  };
}

module.exports = {
  DEV_SESSION_COOKIE_NAME,
  PROD_SESSION_COOKIE_NAME,
  DEV_CSRF_COOKIE_NAME,
  PROD_CSRF_COOKIE_NAME,
  isProductionEnv,
  getSessionCookieName,
  getCsrfCookieName,
  parseDurationMs,
  parseCookies,
  generateCsrfToken,
  getSessionCookieOptions,
  getCsrfCookieOptions,
};
