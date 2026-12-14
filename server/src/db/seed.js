// Creates the demo account (demo@jobtracker.dev / Demo@1234) with sample applications.
// Run once after migrate: npm run seed
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const migrate = require('./migrate');

const DEMO = { name: 'Demo User', email: 'demo@jobtracker.dev', password: 'Demo@1234' };

const samples = [
  ['Razorpay', 'Product Analyst', 'Applied', '2026-12-01', 'Applied via referral.'],
  ['Zerodha', 'Financial Analyst', 'Interview', '2026-11-25', 'Round 2 on Friday.'],
  ['Swiggy', 'FP&A Associate', 'Offer', '2026-11-10', 'Offer letter received.'],
  ['CRED', 'Business Analyst', 'Rejected', '2026-11-05', 'Rejected after case study.'],
  ['Groww', 'Data Analyst', 'Wishlist', '2026-12-10', 'Apply after finishing SQL course.'],
];

async function seed() {
  await migrate();
  // Remove any old demo account so the seed always starts clean.
  await db.query('DELETE FROM users WHERE email = $1', [DEMO.email]);

  const hash = await bcrypt.hash(DEMO.password, 10);
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;

  for (const [company, role, status, appliedDate, notes] of samples) {
    await db.query(
      `INSERT INTO applications (user_id, company, role, status, applied_date, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, company, role, status, appliedDate, notes]
    );
  }
  console.log(`Seeded demo user ${DEMO.email} with ${samples.length} applications.`);
}

seed()
  .then(() => db.pool.end())
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
