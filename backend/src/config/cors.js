const allowedOrigins = (process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  credentials: true,
  origin(origin, callback) {
    // Permit requests without an Origin header (for example, local health checks).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS.'));
  },
};
