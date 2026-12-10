const router = require('express').Router();
const c = require('../controllers/googleBusinessController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('super_admin', 'admin', 'marketing_executive', 'management'));
router.get('/summary', c.getSummary);
router.route('/').get(c.getAll).post(authorize('super_admin', 'admin', 'marketing_executive'), c.create);
router.route('/:id').get(c.getOne)
  .put   (authorize('super_admin', 'admin', 'marketing_executive'), c.update)
  .delete(authorize('super_admin', 'admin'), c.delete);
module.exports = router;
