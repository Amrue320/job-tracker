// The ONE central error-handling middleware. Every error in the app ends up here.
// Express recognises it as an error handler because it has 4 arguments.

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  // Malformed JSON body sent by the client
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  }

  // PostgreSQL unique violation (e.g. email already registered)
  if (err.code === '23505') {
    status = 409;
    message = 'That record already exists';
  }

  // PostgreSQL invalid input (e.g. bad date) or check-constraint failure
  if (err.code === '22P02' || err.code === '22007' || err.code === '23514') {
    status = 400;
    message = 'Invalid value in request';
  }

  if (status === 500) console.error(err); // log unexpected errors only

  res.status(status).json({
    error: {
      message: status === 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
      ...(err.details && { details: err.details }),
    },
  });
}

// For any route that doesn't exist
function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

module.exports = { errorHandler, notFound };
