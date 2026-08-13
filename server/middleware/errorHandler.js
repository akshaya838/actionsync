// Centralized error handler — every controller can just throw or call next(err).
function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Something went wrong on the server',
  });
}

module.exports = errorHandler;
