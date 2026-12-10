const router = require('express').Router();
const sc = require('../controllers/settingsController');
const ic = require('../controllers/integrationController');
const { protect, authorize } = require('../middleware/auth');
router.use(protect);
// Settings
router.get('/',             sc.getSettings);
router.put('/',             authorize('super_admin','admin'), sc.updateSettings);
router.get('/system-info',  sc.getSystemInfo);
router.post('/test-email',  authorize('super_admin'), sc.testEmail);
// Integrations
router.get('/integrations',       ic.getIntegrations);
router.post('/integrations',      authorize('super_admin','admin'), ic.saveIntegration);
router.get('/integrations/webhook-info', ic.getWebhookInfo);
router.post('/integrations/:id/test', authorize('super_admin','admin'), ic.testIntegration);
router.delete('/integrations/:id',authorize('super_admin'), ic.disconnectIntegration);
module.exports = router;
