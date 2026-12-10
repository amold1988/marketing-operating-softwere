const router = require('express').Router();
const c = require('../controllers/teamController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('super_admin', 'admin', 'marketing_executive'));
router.get('/leaderboard', c.getLeaderboard);
router.get('/performance', c.getPerformanceSummary);
router.route('/').get(c.getAll).post(authorize('super_admin', 'admin'), c.create);
router.route('/:id').get(c.getOne).put(authorize('super_admin', 'admin'), c.update);
module.exports = router;
