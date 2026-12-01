const jwt = require('jsonwebtoken');
const ApiError = require('../utils/api-error');

module.exports = function authenticate(req, res, next) {
  const [scheme, token] = String(req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Please log in to continue.'));
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      return next(new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on the server.'));
    }
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || !payload.sub.trim()) throw new Error('Missing subject');
    req.auth = { userId: payload.sub };
    return next();
  } catch {
    return next(new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.'));
  }
};
