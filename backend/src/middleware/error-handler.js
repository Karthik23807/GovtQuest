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

  console.error(error);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
};
