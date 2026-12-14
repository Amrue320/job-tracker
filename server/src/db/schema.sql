-- Job Tracker schema (PostgreSQL)
-- One user has many applications. Deleting a user deletes their applications.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company      VARCHAR(150) NOT NULL,
  role         VARCHAR(150) NOT NULL,
  status       VARCHAR(20)  NOT NULL DEFAULT 'Applied'
               CHECK (status IN ('Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected')),
  applied_date DATE         NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT         NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Every query filters by user_id, so index it.
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
