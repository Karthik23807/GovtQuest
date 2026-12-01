const { createHash, randomBytes, randomInt } = require('node:crypto');
const jwt = require('jsonwebtoken');
const ApiError = require('../../utils/api-error');

function generateOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

function generateResetAuthorizationToken() {
  return randomBytes(32).toString('base64url');
}

function hashResetAuthorizationToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on the server.');
  }
  return jwt.sign({ sub: user.id }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    algorithm: 'HS256',
  });
}

module.exports = {
  generateOtp,
  generateResetAuthorizationToken,
  hashResetAuthorizationToken,
  signAccessToken,
};
