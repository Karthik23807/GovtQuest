const { createHash, randomBytes, randomInt } = require('node:crypto');
const jwt = require('jsonwebtoken');
const ApiError = require('../../utils/api-error');
const { parseDurationMs } = require('../../utils/cookies');

const DEFAULT_PERSISTENT_TTL = '7d';
const DEFAULT_PERSISTENT_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_SESSION_TTL = '1d';
const DEFAULT_SESSION_MS = 24 * 60 * 60 * 1000;

function generateOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

function generateResetAuthorizationToken() {
  return randomBytes(32).toString('base64url');
}

function hashResetAuthorizationToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on the server.');
  }
  return secret;
}

function getTokenLifetime({ remember = false } = {}) {
  const persistentRaw = process.env.JWT_EXPIRES_IN || DEFAULT_PERSISTENT_TTL;
  const persistentMs = parseDurationMs(persistentRaw, DEFAULT_PERSISTENT_MS);
  if (remember) {
    return {
      expiresIn: persistentRaw,
      maxAgeMs: persistentMs,
    };
  }

  const sessionRaw = process.env.JWT_SESSION_EXPIRES_IN || DEFAULT_SESSION_TTL;
  const sessionMs = Math.min(persistentMs, parseDurationMs(sessionRaw, DEFAULT_SESSION_MS));
  return {
    expiresIn: Math.max(1, Math.floor(sessionMs / 1000)),
    maxAgeMs: undefined,
  };
}

function signAccessToken(user, { remember = false } = {}) {
  const secret = getJwtSecret();
  if (!Number.isInteger(user?.tokenVersion) || user.tokenVersion < 0) {
    throw new Error('User tokenVersion is missing or invalid.');
  }
  const { expiresIn, maxAgeMs } = getTokenLifetime({ remember });
  const token = jwt.sign({ sub: user.id, ver: user.tokenVersion }, secret, {
    expiresIn,
    algorithm: 'HS256',
  });
  return { token, maxAgeMs };
}

function verifyAccessToken(token) {
  const secret = getJwtSecret();
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (
      typeof payload.sub !== 'string'
      || !payload.sub.trim()
      || !Number.isInteger(payload.ver)
      || payload.ver < 0
    ) {
      throw new Error('Invalid token claims');
    }
    return { userId: payload.sub, tokenVersion: payload.ver };
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.');
  }
}

module.exports = {
  generateOtp,
  generateResetAuthorizationToken,
  hashResetAuthorizationToken,
  signAccessToken,
  verifyAccessToken,
};
