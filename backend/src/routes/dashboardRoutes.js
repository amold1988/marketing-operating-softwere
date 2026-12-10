const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/overview',           c.getOverview);
router.get('/channel-performance',c.getChannelPerformance);
router.get('/lead-trends',        c.getLeadTrends);
router.get('/marketing-spend',    c.getMarketingSpend);

module.exports = router;
