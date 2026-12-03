const env = require('../config/env');

function notFoundMiddleware(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorMiddleware(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  if (env.nodeEnv !== 'production') {
    console.error(`[Error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected error occurred',
    code: err.code || undefined,
  });
}

module.exports = { notFoundMiddleware, errorMiddleware };
