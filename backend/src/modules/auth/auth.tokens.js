const { randomInt } = require('node:crypto');
const jwt = require('jsonwebtoken');
const ApiError = require('../../utils/api-error');

function generateOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

function signAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on the server.');
  }
  return jwt.sign({ sub: user.id }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = { generateOtp, signAccessToken };
