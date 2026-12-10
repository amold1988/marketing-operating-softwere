const router = require('express').Router();
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.route('/').get(c.getUsers).post(authorize('super_admin','admin'), c.createUser);
router.route('/:id').get(c.getUser).put(authorize('super_admin','admin'), c.updateUser).delete(authorize('super_admin'), c.deleteUser);

module.exports = router;
