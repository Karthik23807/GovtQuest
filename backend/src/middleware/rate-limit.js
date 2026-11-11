const ApiError = require('../utils/api-error');

module.exports = function rateLimit({ windowMs, max, code = 'RATE_LIMITED', message }) {
  const requests = new Map();

  return function limitRequests(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    let entry = requests.get(key);

    if (!entry || now - entry.startedAt >= windowMs) {
      entry = { startedAt: now, count: 0 };
      requests.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.startedAt + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return next(new ApiError(429, code, message, { retryAfterSeconds }));
    }

    if (requests.size > 1000) {
      for (const [address, value] of requests) {
        if (now - value.startedAt >= windowMs) requests.delete(address);
      }
    }
    return next();
  };
};
