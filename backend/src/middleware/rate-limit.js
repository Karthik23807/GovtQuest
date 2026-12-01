const ApiError = require('../utils/api-error');

const MAX_TRACKED_KEYS = 10_000;

module.exports = function rateLimit({ windowMs, max, code = 'RATE_LIMITED', message }) {
  const requests = new Map();

  return function limitRequests(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';

    if (requests.size > 1000) {
      for (const [address, value] of requests) {
        if (now - value.startedAt >= windowMs) requests.delete(address);
      }
    }

    let entry = requests.get(key);

    if (!entry || now - entry.startedAt >= windowMs) {
      if (!entry && requests.size >= MAX_TRACKED_KEYS) {
        const oldestKey = requests.keys().next().value;
        if (oldestKey !== undefined) requests.delete(oldestKey);
      }
      entry = { startedAt: now, count: 0 };
      requests.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.startedAt + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return next(new ApiError(429, code, message, { retryAfterSeconds }));
    }

    return next();
  };
};
