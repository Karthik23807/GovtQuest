const ApiError = require('../utils/api-error');

module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof ApiError) {
    const statusCode = Number.isInteger(error.statusCode)
      && error.statusCode >= 400
      && error.statusCode <= 599
      ? error.statusCode
      : 500;

    return res.status(statusCode).json({
      error: {
        code: error.code || 'API_ERROR',
        message: error.message || 'An unexpected error occurred.',
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
  }

  // Log operational details without request data so credentials, passwords, and OTPs
  // cannot be emitted if an upstream library includes them in an error object.
  console.error('Unhandled API error', {
    method: req.method,
    path: req.originalUrl,
    name: error?.name,
    code: error?.code,
  });
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
};
