// One shared connection pool for the whole app.
const { Pool, types } = require('pg');
require('dotenv').config();

// BUG FIX: by default pg turns a DATE column into a JS Date at local midnight.
// In India (UTC+5:30) "2026-12-01" became "2026-11-30T18:30:00.000Z", so the
// edit form showed the previous day. Return DATE (type id 1082) as plain text.
types.setTypeParser(1082, (value) => value);

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Hosted Postgres (Render, Neon, Supabase) needs SSL.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

module.exports = {
  // Always use parameterised queries ($1, $2...) to prevent SQL injection.
  query: (text, params) => pool.query(text, params),
  pool,
};
