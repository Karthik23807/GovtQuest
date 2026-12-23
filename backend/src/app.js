const express = require('express');
const cors = require('cors');
const corsOptions = require('./config/cors');
const prisma = require('./database/prisma');
const authRoutes = require('./modules/auth/auth.routes');
const contactRoutes = require('./modules/contact/contact.routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');
const { csrfProtection } = require('./middleware/csrf');

const app = express();

app.disable('x-powered-by');

if (process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY !== '') {
  const rawTrustProxy = process.env.TRUST_PROXY.trim();
  if (rawTrustProxy === 'true') app.set('trust proxy', true);
  else if (rawTrustProxy === 'false') app.set('trust proxy', false);
  else if (/^\d+$/.test(rawTrustProxy)) app.set('trust proxy', Number(rawTrustProxy));
  else app.set('trust proxy', rawTrustProxy);
}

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

app.get('/', (req, res) => {
  res.send('GovtQuest Backend is running!');
});

// Retained from the existing starter so the database connection can be checked.
app.get('/api/test-db', async (req, res, next) => {
  try {
    const result = await prisma.$queryRaw`SELECT 1 AS result`;
    res.json({ message: 'Database connected successfully!', result });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
// Keep the previous scaffold prefix working for any existing local clients.
app.use('/api/v1/auth', authRoutes);
app.use('/api/contact', contactRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
