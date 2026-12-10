const router = require('express').Router();
const c      = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// Reports (Admin + Management)
router.get('/summary',              c.getSummary);
router.get('/channel-performance',  c.getChannelPerformance);
router.get('/campaign-performance', c.getCampaignPerformance);
router.get('/monthly-trend',        c.getMonthlyTrend);
router.get('/lead-sources',         c.getLeadSources);
router.get('/conversions',          c.getConversions);
router.get('/employee-performance', c.getEmployeePerformance);
router.get('/data-quality',         c.getDataQuality);
router.get('/management-summary',   c.getManagementSummary);
router.post('/generate',            c.generateReport);

module.exports = router;
