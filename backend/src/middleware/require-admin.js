const ApiError = require('../utils/api-error');

module.exports = function requireAdmin(req, res, next) {
  if (!req.auth?.userId) {
    return next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Please log in to continue.'));
  }

  if (req.auth.role !== 'ADMIN') {
    return next(new ApiError(403, 'FORBIDDEN', 'Admin access is required.'));
  }

  return next();
};
