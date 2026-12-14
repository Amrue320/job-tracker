// Every query includes "user_id = $X" so a user only ever sees,
// edits or deletes their OWN applications.
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { STATUSES } = require('../middleware/validate');

// Convert a database row (snake_case) to the JSON shape the front end uses (camelCase).
const toJSON = (r) => ({
  id: r.id,
  company: r.company,
  role: r.role,
  status: r.status,
  appliedDate: r.applied_date,
  notes: r.notes,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

// GET /api/applications?status=Interview&search=goo
async function list(req, res) {
  const params = [req.user.id];
  let sql = 'SELECT * FROM applications WHERE user_id = $1';

  if (req.query.status) {
    params.push(req.query.status);
    sql += ` AND status = $${params.length}`;
  }
  if (req.query.search && req.query.search.trim()) {
    params.push(`%${req.query.search.trim()}%`);
    sql += ` AND company ILIKE $${params.length}`; // case-insensitive search
  }
  sql += ' ORDER BY applied_date DESC, id DESC';

  const { rows } = await db.query(sql, params);
  res.json({ applications: rows.map(toJSON) });
}

// GET /api/applications/stats  -> { total, byStatus: { Applied: 3, ... } }
async function stats(req, res) {
  const { rows } = await db.query(
    'SELECT status, COUNT(*)::int AS count FROM applications WHERE user_id = $1 GROUP BY status',
    [req.user.id]
  );
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => { byStatus[r.status] = r.count; });
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  res.json({ total, byStatus });
}

// GET /api/applications/:id
async function getOne(req, res) {
  const { rows } = await db.query(
    'SELECT * FROM applications WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (!rows[0]) throw new AppError('Application not found', 404);
  res.json({ application: toJSON(rows[0]) });
}

// POST /api/applications
async function create(req, res) {
  const { company, role, status, appliedDate, notes = '' } = req.body;
  const { rows } = await db.query(
    `INSERT INTO applications (user_id, company, role, status, applied_date, notes)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [req.user.id, company, role, status, appliedDate, notes || '']
  );
  res.status(201).json({ application: toJSON(rows[0]) });
}

// PUT /api/applications/:id
async function update(req, res) {
  const { company, role, status, appliedDate, notes = '' } = req.body;
  const { rows } = await db.query(
    `UPDATE applications
        SET company = $1, role = $2, status = $3, applied_date = $4, notes = $5, updated_at = NOW()
      WHERE id = $6 AND user_id = $7
      RETURNING *`,
    [company, role, status, appliedDate, notes || '', req.params.id, req.user.id]
  );
  // 404 (not 403) so we don't reveal that another user's record exists.
  if (!rows[0]) throw new AppError('Application not found', 404);
  res.json({ application: toJSON(rows[0]) });
}

// DELETE /api/applications/:id
async function remove(req, res) {
  const { rowCount } = await db.query(
    'DELETE FROM applications WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (rowCount === 0) throw new AppError('Application not found', 404);
  res.status(204).end();
}

module.exports = { list, stats, getOne, create, update, remove };
