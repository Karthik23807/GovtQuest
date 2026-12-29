// Keep this file as the backend startup entry point and Vercel-compatible Express export.
// Server initialization and shutdown handling live in src/server.js.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const app = require('./src/app');
const { runServer } = require('./src/server');

if (require.main === module && !process.env.VERCEL) {
  runServer();
}

module.exports = app;
