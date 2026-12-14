// End-to-end API tests against a real PostgreSQL database.
// Run: npm test   (uses DATABASE_URL and JWT_SECRET from .env)
process.env.NODE_ENV = 'test';
process.env.TZ = 'Asia/Kolkata'; // reproduce the date bug conditions
require('dotenv').config();

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const migrate = require('../src/db/migrate');

const stamp = Date.now();
const alice = { name: 'Alice', email: `alice${stamp}@test.dev`, password: 'secret123' };
const bob = { name: 'Bob', email: `bob${stamp}@test.dev`, password: 'secret456' };
let aliceToken, bobToken, appId;

before(async () => {
  await migrate();
  aliceToken = (await request(app).post('/api/auth/signup').send(alice)).body.token;
  bobToken = (await request(app).post('/api/auth/signup').send(bob)).body.token;
});

after(async () => {
  await db.query('DELETE FROM users WHERE email = ANY($1)', [[alice.email, bob.email]]);
  await db.pool.end();
});

const auth = (t) => ({ Authorization: `Bearer ${t}` });
const sample = { company: 'Google', role: 'Analyst', status: 'Applied', appliedDate: '2026-12-01', notes: 'hi' };

test('signup stores a bcrypt hash, not the password', async () => {
  const { rows } = await db.query('SELECT password_hash FROM users WHERE email = $1', [alice.email]);
  assert.match(rows[0].password_hash, /^\$2[aby]\$10\$/);
});

test('duplicate signup is rejected with 409', async () => {
  const res = await request(app).post('/api/auth/signup').send(alice);
  assert.equal(res.status, 409);
});

test('signup validation returns field errors', async () => {
  const res = await request(app).post('/api/auth/signup').send({ name: '', email: 'bad', password: 'short' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.details.length, 3);
});

test('login works and wrong password fails', async () => {
  const ok = await request(app).post('/api/auth/login').send({ email: alice.email, password: alice.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  const bad = await request(app).post('/api/auth/login').send({ email: alice.email, password: 'wrong999' });
  assert.equal(bad.status, 401);
});

test('routes need a token', async () => {
  assert.equal((await request(app).get('/api/applications')).status, 401);
  assert.equal((await request(app).get('/api/applications').set(auth('garbage'))).status, 401);
});

test('create keeps the exact date (timezone bug fixed)', async () => {
  const res = await request(app).post('/api/applications').set(auth(aliceToken)).send(sample);
  assert.equal(res.status, 201);
  assert.equal(res.body.application.appliedDate, '2026-12-01');
  appId = res.body.application.id;
});

test('create validates input', async () => {
  const res = await request(app).post('/api/applications').set(auth(aliceToken))
    .send({ ...sample, status: 'Ghosted', appliedDate: 'yesterday' });
  assert.equal(res.status, 400);
});

test('list, filter, search and stats', async () => {
  await request(app).post('/api/applications').set(auth(aliceToken))
    .send({ ...sample, company: 'Microsoft', status: 'Interview' });

  const all = await request(app).get('/api/applications').set(auth(aliceToken));
  assert.equal(all.body.applications.length, 2);

  const byStatus = await request(app).get('/api/applications?status=Interview').set(auth(aliceToken));
  assert.deepEqual(byStatus.body.applications.map((a) => a.company), ['Microsoft']);

  const search = await request(app).get('/api/applications?search=goo').set(auth(aliceToken));
  assert.deepEqual(search.body.applications.map((a) => a.company), ['Google']);

  const stats = await request(app).get('/api/applications/stats').set(auth(aliceToken));
  assert.equal(stats.body.total, 2);
  assert.equal(stats.body.byStatus.Interview, 1);
  assert.equal(stats.body.byStatus.Offer, 0);
});

test("a user cannot see, edit or delete another user's application", async () => {
  assert.equal((await request(app).get('/api/applications').set(auth(bobToken))).body.applications.length, 0);
  assert.equal((await request(app).get(`/api/applications/${appId}`).set(auth(bobToken))).status, 404);
  assert.equal((await request(app).put(`/api/applications/${appId}`).set(auth(bobToken)).send(sample)).status, 404);
  assert.equal((await request(app).delete(`/api/applications/${appId}`).set(auth(bobToken))).status, 404);
});

test('update and delete own application', async () => {
  const upd = await request(app).put(`/api/applications/${appId}`).set(auth(aliceToken))
    .send({ ...sample, status: 'Offer' });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.application.status, 'Offer');

  assert.equal((await request(app).delete(`/api/applications/${appId}`).set(auth(aliceToken))).status, 204);
  assert.equal((await request(app).get(`/api/applications/${appId}`).set(auth(aliceToken))).status, 404);
});

test('bad JSON and unknown routes go through the central error handler', async () => {
  const badJson = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
  assert.equal(badJson.status, 400);
  assert.equal((await request(app).get('/api/nope')).status, 404);
});
