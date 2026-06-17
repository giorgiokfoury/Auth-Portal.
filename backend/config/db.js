// MySQL connection pool using mysql2 (promise API).
// All queries throughout the app use this pool with parameterized statements.
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'auth_portal',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Use named/positional placeholders for prepared statements
  namedPlaceholders: false,
});

// Verify connectivity at startup and print a clear message.
async function verifyConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    console.log(`[db] Connected to MySQL database "${process.env.DB_NAME}" on ${process.env.DB_HOST}`);
  } finally {
    conn.release();
  }
}

module.exports = { pool, verifyConnection };
