# 💼 Job Tracker

A full-stack web app where job seekers sign up, log in and track every job application they make: company, role, status, applied date and notes.

**Live app:** https://job-tracker-1c2x-nk92aa5hp-amrue320s-projects.vercel.app  
**Live API:** https://job-tracker-api-humw.onrender.com
### Demo login

| Email | Password |
|---|---|
| `demo@jobtracker.dev` | `Demo@1234` |

On the login page, click **Use demo login** to fill these in.

> The API runs on Render's free plan. It sleeps when idle, so the first request can take about 30–50 seconds.

---

## Features

- **Sign up and log in.** Passwords are hashed with bcrypt and sessions use a JWT. Each user only ever sees their own applications.
- **Add, edit and delete applications** through validated forms. Validation runs in the browser *and* on the server.
- **Dashboard** with a count of applications per status. Click a tile to filter by that status, or search by company name. Filters are kept in the URL, so they survive a refresh.
- **Loading and error states** on every API call, with a "Try again" button when loading fails.
- **Responsive** layout that works on phones and laptops.

## Tech stack

| Layer | Tech |
|---|---|
| Front end | React 18, Vite, React Router 6, Context API, plain CSS |
| Back end | Node.js, Express 4, express-validator, jsonwebtoken, bcryptjs |
| Database | PostgreSQL (`pg` driver, plain parameterised SQL) |
| Testing | Node's built-in test runner + Supertest (11 API tests) |
| Hosting | Vercel (front end), Render (API + Postgres) |

## Folder structure

```
job-tracker/
├── client/                      React front end
│   ├── src/
│   │   ├── api/client.js        all fetch calls; adds the JWT header; handles errors
│   │   ├── context/AuthContext.jsx   global auth state (user, login, signup, logout)
│   │   ├── components/          Navbar, ApplicationForm, RouteGuards, Spinner, ...
│   │   ├── pages/               Login, Signup, Dashboard, AddApplication, EditApplication
│   │   ├── App.jsx              routes
│   │   └── main.jsx             entry point
│   └── vercel.json              send all routes to index.html (SPA)
├── server/                      Express API
│   ├── src/
│   │   ├── config/db.js         PostgreSQL connection pool
│   │   ├── db/schema.sql        users + applications tables
│   │   ├── db/migrate.js        creates tables
│   │   ├── db/seed.js           creates the demo user
│   │   ├── middleware/          auth (JWT check), validate, errorHandler
│   │   ├── controllers/         auth + application logic (SQL queries)
│   │   ├── routes/              express.Router definitions
│   │   ├── app.js               builds the Express app (middleware order)
│   │   └── index.js             starts the server
│   └── tests/api.test.js
└── render.yaml                  Render deploy blueprint
```

## Database schema

```sql
users        (id PK, name, email UNIQUE, password_hash, created_at)
applications (id PK, user_id FK -> users.id ON DELETE CASCADE,
              company, role, status CHECK IN (Wishlist, Applied, Interview, Offer, Rejected),
              applied_date DATE, notes, created_at, updated_at)
```

One user has many applications. Every application query includes `WHERE user_id = <logged-in user>`.

## API routes

Base URL: `/api`. Routes marked 🔒 need the header `Authorization: Bearer <token>`.

| Method | Route | Body / query | Response |
|---|---|---|---|
| GET | `/health` | – | `{ status: "ok" }` |
| POST | `/auth/signup` | `{ name, email, password }` | `201 { token, user }` |
| POST | `/auth/login` | `{ email, password }` | `200 { token, user }` |
| GET 🔒 | `/auth/me` | – | `{ user }` |
| GET 🔒 | `/applications` | `?status=Offer&search=goo` (both optional) | `{ applications: [...] }` |
| GET 🔒 | `/applications/stats` | – | `{ total, byStatus: { Applied: 2, ... } }` |
| GET 🔒 | `/applications/:id` | – | `{ application }` |
| POST 🔒 | `/applications` | `{ company, role, status, appliedDate, notes }` | `201 { application }` |
| PUT 🔒 | `/applications/:id` | same as POST | `{ application }` |
| DELETE 🔒 | `/applications/:id` | – | `204 No Content` |

Every error comes back in the same shape from one central error handler:

```json
{ "error": { "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] } }
```

Status codes used: `400` invalid input, `401` not logged in or bad token, `404` not found (including another user's record), `409` email already registered, `500` server error.

## Run it locally

**You need:** Node.js 18+ and PostgreSQL (local, or a free [Neon](https://neon.tech) database).

```bash
# 1. Clone
git clone https://github.com/YOUR-USERNAME/job-tracker.git
cd job-tracker

# 2. Database (skip if you use Neon - just copy its connection string)
createdb jobtracker

# 3. API
cd server
cp .env.example .env        # then edit DATABASE_URL and JWT_SECRET
npm install
npm run seed                # creates tables + demo user
npm run dev                 # http://localhost:5000

# 4. Front end (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

Run the API tests (they need the database from step 2):

```bash
cd server && npm test
```

## Deploy

**API and database on Render**
1. Push this repo to GitHub.
2. On Render, go to **New → Blueprint** and pick the repo. `render.yaml` creates the API and a Postgres database, and generates `JWT_SECRET` for you.
3. When the deploy finishes, open the API service's **Shell** and run `npm run seed` to create the demo user.

Render's free Postgres expires after 30 days. For a database that lasts, create a free Neon database instead: set `DATABASE_URL` to its connection string and `DB_SSL=true`.

**Front end on Vercel**
1. **Add New Project** → import the repo → set **Root Directory** to `client`.
2. Add the environment variable `VITE_API_URL` = `https://YOUR-API.onrender.com/api`.
3. Deploy, then go back to Render and set `CLIENT_URL` to your Vercel URL, so CORS allows it.

Netlify works too: base directory `client`, build command `npm run build`, publish directory `client/dist`. `public/_redirects` handles routing.

## Security notes

- Passwords are hashed with bcrypt (10 salt rounds). `bcryptjs` is a pure-JavaScript bcrypt, so there is no native build step on the host.
- JWTs are signed with `JWT_SECRET` and expire after 7 days. When the API returns a 401, the front end logs the user out.
- All SQL is parameterised (`$1, $2`), which prevents SQL injection.
- If you ask for another user's application, you get `404`, not `403`, so the API never confirms that it exists.
- CORS only allows the front-end URL. `.env` files are git-ignored.

## What I'd improve next

- Store the JWT in an httpOnly cookie instead of `localStorage`, to reduce XSS risk. Add refresh tokens.
- Add pagination and sorting for users with many applications.
- Add an interview timeline per application with reminders, a CSV export and charts.
- Add rate limiting on login, and front-end tests with React Testing Library.
