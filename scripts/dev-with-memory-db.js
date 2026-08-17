/**
 * Start an ephemeral MySQL (no system MySQL root access needed),
 * apply schema, seed data, then run the Flood Guardians app.
 *
 * Usage: npm run dev:memory
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const mysql = require('mysql2/promise');
const { createDB } = require('mysql-memory-server');

async function main() {
  console.log('Starting ephemeral MySQL (first run may download binaries)...');

  const db = await createDB({
    dbName: 'flood_guardians',
    username: 'root',
    logLevel: 'ERROR',
    xEnabled: 'OFF',
  });

  process.env.DB_HOST = '127.0.0.1';
  process.env.DB_PORT = String(db.port);
  process.env.DB_USER = db.username;
  process.env.DB_PASSWORD = '';
  process.env.DB_NAME = db.dbName;
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'flood_guardians_dev_secret_change_in_production_32';
  process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
  process.env.PORT = process.env.PORT || '3000';
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';

  console.log(`MySQL ready on ${process.env.DB_HOST}:${process.env.DB_PORT} / ${db.dbName}`);

  // Apply schema tables
  const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
  let schema = fs.readFileSync(schemaPath, 'utf8');
  schema = schema
    .replace(/CREATE DATABASE[\s\S]*?;/gi, '')
    .replace(/USE\s+\w+\s*;/gi, '')
    .trim();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });
  await conn.query(schema);
  const [tables] = await conn.query('SHOW TABLES');
  console.log(
    'Schema applied. Tables:',
    tables.map((t) => Object.values(t)[0]).join(', ')
  );
  await conn.end();

  await new Promise((resolve, reject) => {
    const seed = spawn(process.execPath, [path.join(__dirname, 'seed.js')], {
      env: { ...process.env },
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
    });
    seed.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`seed exited with code ${code}`))
    );
  });

  delete require.cache[require.resolve('../src/config/env')];
  delete require.cache[require.resolve('../src/config/db')];
  delete require.cache[require.resolve('../src/app')];
  delete require.cache[require.resolve('../server')];

  require('../server.js');

  const shutdown = async () => {
    console.log('\nShutting down...');
    try {
      await db.stop();
    } catch (e) {
      console.error(e.message);
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
