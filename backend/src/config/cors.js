const ApiError = require('../utils/api-error');

const allowedOrigins = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => Boolean(origin) && origin !== '*');

function isLocalDevelopmentOrigin(origin) {
  if (process.env.NODE_ENV !== 'development') return false;

  try {
    const url = new URL(origin);
    const port = Number(url.port);
    return url.protocol === 'http:'
      && (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]')
      && Number.isInteger(port)
      && port >= 1
      && port <= 65535;
  } catch {
    return false;
  }
}

module.exports = {
  credentials: true,
  origin(origin, callback) {
    // Permit requests without an Origin header (for example, local health checks).
    if (!origin || allowedOrigins.includes(origin) || isLocalDevelopmentOrigin(origin)) {
      return callback(null, true);
    }
    return callback(new ApiError(403, 'CORS_ORIGIN_DENIED', 'Origin is not allowed by CORS.'));
  },
};
