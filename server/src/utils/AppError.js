// An error that carries an HTTP status code, so the central error handler
// knows what to send back. Throw it anywhere: throw new AppError('Not found', 404)
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = AppError;
