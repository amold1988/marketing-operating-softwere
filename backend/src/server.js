
require('dotenv').config();

const dns = require('node:dns');

// MongoDB connection से पहले DNS resolver सेट करें
dns.setServers(['8.8.8.8', '8.8.4.4']);

const http = require('http');
const { Server: SocketServer } = require('socket.io');

const app = require('./app');
const { connectDB } = require('./config/database');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // पहले MongoDB connect होगा
    await connectDB();

    const server = http.createServer(app);

    // Socket.IO
    const io = new SocketServer(server, {
      cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        credentials: true
      }
    });

    io.on('connection', (socket) => {
      logger.info(`Socket connected: ${socket.id}`);

      socket.on('join', (userId) => {
        socket.join(`user:${userId}`);
      });

      socket.on('disconnect', () => {
        logger.info(`Socket disconnected: ${socket.id}`);
      });
    });

    app.set('io', io);

    server.listen(PORT, () => {
      logger.info(
        `🚀 MOS Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`
      );

      logger.info(
        `📊 MongoDB Mode: ${(process.env.MONGODB_MODE || 'local').toUpperCase()}`
      );

      logger.info(`🔗 API: http://localhost:${PORT}/api`);
      logger.info(`💊 Health: http://localhost:${PORT}/api/system/health`);
    });

    process.on('unhandledRejection', (err) => {
      logger.error(`Unhandled Rejection: ${err.message}`);
      server.close(() => process.exit(1));
    });

    process.on('SIGTERM', () => {
      server.close(() => logger.info('Process terminated'));
    });

  } catch (error) {
    logger.error(`❌ Server startup failed: ${error.message}`);
    process.exit(1);
  }
};

startServer();
