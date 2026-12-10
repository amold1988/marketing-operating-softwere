const router = require('express').Router();
const { getDBStatus } = require('../config/database');

router.get('/health', (req, res) => {
  const db = getDBStatus();
  res.status(db.status === 'connected' ? 200 : 503).json({
    success: db.status === 'connected',
    app: 'MOS - Marketing Operating System',
    version: '1.0.0',
    database: db,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
});

module.exports = router;
