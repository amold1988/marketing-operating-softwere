const router = require('express').Router();
const c      = require('../controllers/liveIntegrationController');
const { protect } = require('../middleware/auth');

// Status (protected)
router.get('/status',               protect, c.getStatus);

// Meta Ads sync (protected)
router.get('/meta/campaigns',        protect, c.syncMetaCampaigns);
router.post('/meta/sync-leads',      protect, c.syncMetaLeads);

// IndiaMART sync (protected)
router.post('/indiamart/sync',       protect, c.syncIndiaMARTLeads);

// Google Search Console (protected)
router.get('/google/gsc',            protect, c.getGSCData);

// Public webhooks (no auth — from external platforms)
router.post('/capture/website',      c.captureWebsiteLead);
router.post('/capture/livechat',     c.captureLiveChatLead);
router.post('/capture/whatsapp',     c.captureWhatsAppLead);
router.get('/capture/whatsapp',      c.verifyWhatsApp);

module.exports = router;
