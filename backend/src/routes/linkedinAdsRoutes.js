const router = require('express').Router();
const c = require('../controllers/linkedinAdsController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/summary', c.getSummary);
router.get('/trend',   c.getMonthlyTrend);
router.route('/').get(c.getAll).post(c.create);
router.route('/:id').get(c.getOne).put(c.update).delete(c.delete);
module.exports = router;
