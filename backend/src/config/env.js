const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const rawPort = process.env.PORT?.trim() || '5000';

if (!/^\d+$/.test(rawPort)) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const port = Number(rawPort);

if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

module.exports = { port };
