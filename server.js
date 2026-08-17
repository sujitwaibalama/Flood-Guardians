require('dotenv').config();
const app = require('./src/app');
const env = require('./src/config/env');
const { testConnection } = require('./src/config/db');
const { ensureTables } = require('./src/config/schema');
const { migrate } = require('./src/config/migrate');
const { seedDemoIfEmpty } = require('./src/config/bootstrap');

async function start() {
  try {
    await testConnection();
    await ensureTables();
    await migrate();
    await seedDemoIfEmpty();
    const server = app.listen(env.port, env.host, () => {
      console.log(`Flood Guardians running on http://localhost:${env.port}`);
      console.log(`Environment: ${env.nodeEnv}`);
    });

    const shutdown = (signal) => {
      console.log(`\n${signal} received, shutting down...`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 8000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
