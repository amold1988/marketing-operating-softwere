
require('dotenv').config();

const dns = require('node:dns');

// DNS resolver for MongoDB Atlas
dns.setServers(['8.8.8.8', '8.8.4.4']);

const http = require('http');
const { Server: SocketServer } = require('socket.io');

const app = require('./app');
const { connectDB } = require('./config/database');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

// ==================================================
// 1. FRONTEND ORIGINS
// ==================================================

const allowedOrigins = [
  'https://marketing-operating-softweres.onrender.com',
  'https://markdownonsteroids.netlify.app',
  'http://localhost:5173',

  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,

  ...(process.env.ALLOWED_ORIGINS || '').split(',')
]
  .filter(Boolean)
  .map(origin => origin.trim().replace(/\/+$/, ''));

// ==================================================
// 2. SOCKET.IO CORS
// ==================================================

const ioCorsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.trim().replace(/\/+$/, '');

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    logger.error(`Socket.IO CORS blocked: ${origin}`);
    return callback(new Error('Socket.IO CORS origin not allowed'));
  },

  credentials: true,

  methods: ['GET', 'POST']
};

// ==================================================
// 3. START SERVER
// ==================================================

const startServer = async () => {
  let server;

  try {
    logger.info('Starting Marketing Operating System...');

    // MongoDB connection
    await connectDB();

    logger.info('MongoDB connection established');

    // HTTP server
    server = http.createServer(app);

    // Socket.IO
    const io = new SocketServer(server, {
      cors: ioCorsOptions
    });

    io.on('connection', (socket) => {
      logger.info(`Socket connected: ${socket.id}`);

      socket.on('join', (userId) => {
        if (userId) {
          socket.join(`user:${userId}`);
        }
      });

      socket.on('disconnect', () => {
        logger.info(`Socket disconnected: ${socket.id}`);
      });
    });

    app.set('io', io);

    // ==================================================
    // 4. SERVER LISTEN
    // ==================================================

    server.listen(PORT, '0.0.0.0', () => {
      logger.info(
        `MOS Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`
      );

      logger.info(
        `MongoDB Mode: ${(process.env.MONGODB_MODE || 'local').toUpperCase()}`
      );

      logger.info(`Allowed Frontend Origins: ${allowedOrigins.join(', ')}`);

      logger.info('API: /');
      logger.info('Health: /api/system/health');
      logger.info('Login: /api/auth/login');
    });

    // ==================================================
    // 5. SERVER ERROR HANDLING
    // ==================================================

    server.on('error', (error) => {
      logger.error(`HTTP Server Error: ${error.message}`);
    });

    process.on('unhandledRejection', (error) => {
      logger.error(`Unhandled Rejection: ${error.message}`);

      if (server) {
        server.close(() => process.exit(1));
      } else {
        process.exit(1);
      }
    });

    process.on('uncaughtException', (error) => {
      logger.error(`Uncaught Exception: ${error.message}`);
      process.exit(1);
    });

    process.on('SIGTERM', () => {
      logger.info('SIGTERM received. Closing server...');

      if (server) {
        server.close(() => {
          logger.info('Server closed');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    });

  } catch (error) {
    logger.error(`Server startup failed: ${error.stack || error.message}`);
    process.exit(1);
  }
};

startServer();