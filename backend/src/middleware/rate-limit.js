const ApiError = require('../utils/api-error');

const MAX_TRACKED_KEYS = 10_000;
const MAX_CLEANUP_INTERVAL_MS = 60_000;

module.exports = function rateLimit({
  windowMs,
  max,
  code = 'RATE_LIMITED',
  message,
  cleanupIntervalMs,
}) {
  const requests = new Map();
  const resolvedCleanupIntervalMs = cleanupIntervalMs
    ?? Math.min(Math.max(windowMs, 10), MAX_CLEANUP_INTERVAL_MS);
  let lastCleanupAt = Date.now();

  function pruneExpired(now = Date.now()) {
    lastCleanupAt = now;
    for (const [address, value] of requests) {
      if (now - value.startedAt >= windowMs) {
        requests.delete(address);
      }
    }
  }

  const cleanupTimer = setInterval(() => {
    if (requests.size > 0) {
      pruneExpired();
    }
  }, resolvedCleanupIntervalMs);
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  function limitRequests(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';

    if (now - lastCleanupAt >= resolvedCleanupIntervalMs || requests.size > 1000) {
      pruneExpired(now);
    }

    let entry = requests.get(key);

    if (!entry || now - entry.startedAt >= windowMs) {
      if (entry) {
        requests.delete(key);
      } else if (requests.size >= MAX_TRACKED_KEYS) {
        pruneExpired(now);
        if (requests.size >= MAX_TRACKED_KEYS) {
          const oldestKey = requests.keys().next().value;
          if (oldestKey !== undefined) requests.delete(oldestKey);
        }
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
  }

  Object.defineProperty(limitRequests, 'trackedKeyCount', {
    get() {
      return requests.size;
    },
  });

  return limitRequests;
};
