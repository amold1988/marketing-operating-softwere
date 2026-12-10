const mongoose = require('mongoose');
const logger = require('../utils/logger');

const getConnectionURI = () => {
  const mode = (process.env.MONGODB_MODE || 'local').toLowerCase();
  if (mode === 'atlas') {
    if (!process.env.MONGODB_ATLAS_URI) throw new Error('MONGODB_ATLAS_URI not set');
    return { uri: process.env.MONGODB_ATLAS_URI, mode: 'Atlas' };
  }
  return {
    uri: process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/marketing_operating_system',
    mode: 'Local',
  };
};

const connectDB = async () => {
  const { uri, mode } = getConnectionURI();
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    logger.info(`✅ MongoDB [${mode}] connected → ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    logger.error(`❌ MongoDB [${mode}] connection failed: ${err.message}`);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => logger.warn('⚠️  MongoDB disconnected'));
mongoose.connection.on('reconnected',  () => logger.info('🔄 MongoDB reconnected'));
mongoose.connection.on('error', (err)  => logger.error(`MongoDB error: ${err.message}`));

const getDBStatus = () => {
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  return {
    status: states[mongoose.connection.readyState] || 'unknown',
    mode:   process.env.MONGODB_MODE || 'local',
    host:   mongoose.connection.host  || null,
    dbName: mongoose.connection.name  || null,
  };
};

module.exports = { connectDB, getDBStatus };
