const winston = require('winston');
const path = require('path');

const fmt = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ level, message, timestamp, stack }) =>
    `${timestamp} [${level.toUpperCase()}]: ${stack || message}`)
);

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
  format: fmt,
  transports: [
    new winston.transports.Console({ format: winston.format.combine(winston.format.colorize(), fmt) }),
    new winston.transports.File({ filename: path.join(__dirname, '../../logs/error.log'), level: 'error', maxsize: 5242880, maxFiles: 5 }),
    new winston.transports.File({ filename: path.join(__dirname, '../../logs/combined.log'), maxsize: 5242880, maxFiles: 5 }),
  ],
});

module.exports = logger;
