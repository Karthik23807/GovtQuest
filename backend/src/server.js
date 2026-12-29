const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const prisma = require('./database/prisma');

let server;
let isShuttingDown = false;

async function startServer() {
  const { port } = require('./config/env');
  await prisma.$connect();

  server = app.listen(port, () => {
    console.log(`GovtQuest backend listening on port ${port}`);
  });

  server.on('error', (error) => {
    console.error('Backend server error:', error);
    process.exitCode = 1;
  });

  return server;
}

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received; shutting down GovtQuest backend.`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await prisma.$disconnect();
  } catch (error) {
    console.error('Error during backend shutdown:', error);
    process.exitCode = 1;
  }
}

function runServer() {
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return startServer().catch(async (error) => {
    console.error('Failed to start GovtQuest backend:', error);
    process.exitCode = 1;
    await prisma.$disconnect().catch(() => {});
  });
}

if (require.main === module && !process.env.VERCEL) {
  runServer();
}

module.exports = { startServer, shutdown, runServer };
