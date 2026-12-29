const express = require('express');
const cors = require('cors');
const corsOptions = require('./config/cors');
const authRoutes = require('./modules/auth/auth.routes');
const contactRoutes = require('./modules/contact/contact.routes');
const eligibilityRoutes = require('./modules/eligibility/eligibility.routes');
const eligibilityAdminRoutes = require('./modules/eligibility/eligibility.admin.routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');
const { csrfProtection } = require('./middleware/csrf');
const rateLimit = require('./middleware/rate-limit');

const MAX_TRUST_PROXY_HOPS = 20;

function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    return false;
  }

  if (typeof rawValue === 'boolean') {
    if (rawValue === false) return false;
    throw new Error('Invalid TRUST_PROXY: "true" is not allowed because it trusts spoofable X-Forwarded-For headers. Use an integer hop count (for example, 1 or 2) or "false".');
  }

  if (typeof rawValue === 'number') {
    if (Number.isInteger(rawValue) && rawValue >= 0 && rawValue <= MAX_TRUST_PROXY_HOPS) {
      return rawValue === 0 ? false : rawValue;
    }
    throw new Error(`Invalid TRUST_PROXY: hop count must be an integer between 0 and ${MAX_TRUST_PROXY_HOPS}.`);
  }

  const trimmed = String(rawValue).trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'false') {
    return false;
  }

  if (trimmed.toLowerCase() === 'true') {
    throw new Error('Invalid TRUST_PROXY: "true" is not allowed because it trusts spoofable X-Forwarded-For headers. Use an integer hop count (for example, 1 or 2) or "false".');
  }

  if (/^\d+$/.test(trimmed)) {
    const hops = Number(trimmed);
    if (Number.isSafeInteger(hops) && hops >= 0 && hops <= MAX_TRUST_PROXY_HOPS) {
      return hops === 0 ? false : hops;
    }
    throw new Error(`Invalid TRUST_PROXY: hop count must be an integer between 0 and ${MAX_TRUST_PROXY_HOPS}.`);
  }

  throw new Error(`Invalid TRUST_PROXY: "${trimmed}" is not supported. Leave empty, use "false", or specify an integer hop count (for example, 1 or 2).`);
}

function createApp({ trustProxy = process.env.TRUST_PROXY } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', parseTrustProxy(trustProxy));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Origin-Agent-Cluster', '?1');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', csrfProtection);

  const healthRateLimit = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    code: 'HEALTH_RATE_LIMITED',
    message: 'Too many health check requests. Please try again later.',
  });

  app.get('/', (req, res) => {
    res.send('GovtQuest Backend is running!');
  });

  app.get('/health', healthRateLimit, (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  // Keep the previous scaffold prefix working for any existing local clients.
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/eligibility', eligibilityRoutes);
  app.use('/api/admin/eligibility', eligibilityAdminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();
app.createApp = createApp;
app.parseTrustProxy = parseTrustProxy;

module.exports = app;
