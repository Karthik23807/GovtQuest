const express = require('express');
const cors = require('cors');
const corsOptions = require('./config/cors');
const prisma = require('./database/prisma');
const authRoutes = require('./modules/auth/auth.routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');

const app = express();

app.use(cors(corsOptions));
app.use(express.json({ limit: '10kb' }));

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

app.use(notFound);
app.use(errorHandler);

module.exports = app;
