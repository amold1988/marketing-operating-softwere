const router = require('express').Router();
const c = require('../controllers/campaignController');
const { protect, authorize } = require('../middleware/auth');
router.use(protect);
router.get('/stats', c.getCampaignStats);
router.route('/').get(c.getCampaigns).post(c.createCampaign);
router.route('/:id').get(c.getCampaign).put(c.updateCampaign).delete(authorize('super_admin','admin'), c.deleteCampaign);
module.exports = router;
