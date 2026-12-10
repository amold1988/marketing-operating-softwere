const router = require('express').Router();
const c = require('../controllers/roleController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/my-permissions', c.getMyPermissions);
router.get('/',               authorize('super_admin', 'admin'), c.getRoles);
router.put('/:role',          authorize('super_admin'),          c.updateRole);
module.exports = router;
