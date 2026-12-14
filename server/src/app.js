// Builds the Express app. Kept separate from index.js so tests can import it
// without starting a real server.
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/auth.routes');
const applicationRoutes = require('./routes/application.routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// 1. CORS - only our front end may call the API from a browser
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));

// 2. JSON body parsing (limit stops huge payloads)
app.use(express.json({ limit: '100kb' }));

// 3. Request logging (skipped during tests)
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Health check - Render pings this, and it's handy to wake a sleeping free instance
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// 4. Routers
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// 5. Unknown routes -> 404, then the ONE central error handler (always last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
