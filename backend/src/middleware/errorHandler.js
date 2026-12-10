const logger = require('../utils/logger');

module.exports = (err, req, res, next) => {
  let { statusCode = 500, message = 'Internal Server Error' } = err;

  if (err.name === 'CastError') { message = `Invalid ${err.path}: ${err.value}`; statusCode = 400; }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`; statusCode = 400;
  }
  if (err.name === 'ValidationError') {
    message = Object.values(err.errors).map(e => e.message).join('. '); statusCode = 400;
  }
  if (err.name === 'JsonWebTokenError') { message = 'Invalid token'; statusCode = 401; }
  if (err.name === 'TokenExpiredError') { message = 'Token expired'; statusCode = 401; }

  if (statusCode >= 500) logger.error(`${err.message}\n${err.stack}`);

  res.status(statusCode).json({
    success: false, message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
