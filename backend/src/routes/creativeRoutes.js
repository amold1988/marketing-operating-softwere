const router = require('express').Router();
const c = require('../controllers/creativeController');
const { protect } = require('../middleware/auth');
const { requirePermission: perm } = require('../middleware/permission');

router.use(protect);
router.get('/stats', perm('creatives_view'), c.getStats);
router.route('/').get(perm('creatives_view'), c.getAll).post(perm('creatives_create'), c.create);
router.route('/:id').get(perm('creatives_view'), c.getOne).put(perm('creatives_approve'), c.update);
router.post('/:id/assign',  perm('creatives_approve'), c.assign);
router.post('/:id/approve', perm('creatives_approve'), c.approve);
router.post('/:id/changes', perm('creatives_approve'), c.requestChanges);
router.post('/:id/start',   perm('creatives_design'),  c.start);
router.post('/:id/submit',  perm('creatives_design'),  c.submitDraft);
module.exports = router;
