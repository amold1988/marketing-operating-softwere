const router = require('express').Router();
const c = require('../controllers/expenseController');
const { protect, authorize } = require('../middleware/auth');
router.use(protect);
router.route('/').get(c.getExpenses).post(c.createExpense);
router.route('/:id').put(c.updateExpense).delete(authorize('super_admin','admin'), c.deleteExpense);
module.exports = router;
