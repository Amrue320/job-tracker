// One shared connection pool for the whole app.
const { Pool } = require('pg');
require('dotenv').config();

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
