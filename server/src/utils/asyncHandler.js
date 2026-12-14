// Wraps an async route handler so any rejected promise goes to next(err)
// and reaches the central error handler (Express 4 doesn't do this itself).
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
