const mysql = require('mysql2/promise');
const env = require('./env');

const poolConfig = {
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: false,
  dateStrings: true,
  charset: 'utf8mb4',
  connectTimeout: 15000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
};

if (env.db.ssl) {
  poolConfig.ssl = env.db.ssl;
}

const pool = mysql.createPool(poolConfig);

async function testConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    console.log(`MySQL connected: ${env.db.host}/${env.db.database}`);
  } finally {
    conn.release();
  }
}

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { pool, query, testConnection };
