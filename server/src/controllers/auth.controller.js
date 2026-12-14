const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

// Token is CREATED here. "sub" (subject) holds the user id.
function createToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

// POST /api/auth/signup
async function signup(req, res) {
  const { name, email, password } = req.body;

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) throw new AppError('An account with this email already exists', 409);

  // Never store the plain password - only the bcrypt hash.
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
    [name, email, passwordHash]
  );

  const user = rows[0];
  res.status(201).json({ token: createToken(user.id), user: publicUser(user) });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];

  // Same message for "no such user" and "wrong password" so attackers can't
  // find out which emails are registered.
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new AppError('Invalid email or password', 401);

  res.json({ token: createToken(user.id), user: publicUser(user) });
}

// GET /api/auth/me  - used by the front end to restore a session on page reload
async function me(req, res) {
  const { rows } = await db.query('SELECT id, name, email FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0]) throw new AppError('User no longer exists', 401);
  res.json({ user: publicUser(rows[0]) });
}

module.exports = { signup, login, me };
