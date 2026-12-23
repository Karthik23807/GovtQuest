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

  if (error?.type === 'entity.parse.failed' || (error instanceof SyntaxError && error?.status === 400 && 'body' in error)) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON request body.',
      },
    });
  }

  if (error?.type === 'entity.too.large' || error?.status === 413) {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the allowed size limit.',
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
