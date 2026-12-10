const router   = require('express').Router();
const Lead     = require('../models/Lead');
const DupSvc   = require('../services/duplicateDetection/duplicateService');
const NotifSvc = require('../services/notifications/notificationService');
const User     = require('../models/User');
const logger   = require('../utils/logger');
const catchAsync = require('../utils/catchAsync');

// Generic lead webhook — accepts from any source
router.post('/leads', catchAsync(async (req, res) => {
  const data = req.body;
  if (!data.customerName && !data.mobile && !data.email) {
    return res.status(400).json({ success:false, message:'At least name, mobile or email required' });
  }
  const dupeCheck = await DupSvc.check(data);
  const lead = await Lead.create({
    ...data,
    source:     data.source || 'webhook',
    dataSource: 'webhook',
    isDuplicate: dupeCheck.isDuplicate,
    duplicateOf: dupeCheck.isDuplicate ? dupeCheck.existingLead._id : undefined,
  });
  logger.info(`Webhook lead captured: ${lead.leadId} — ${lead.customerName}`);
  // Notify admins
  const admins = await User.find({ role:{ $in:['super_admin','admin'] }, isActive:true }).select('_id');
  if (admins.length) await NotifSvc.newEnquiry(lead, admins.map(a=>a._id));
  res.status(201).json({ success:true, leadId: lead.leadId, isDuplicate: dupeCheck.isDuplicate });
}));

// Meta Lead Ads webhook
router.post('/meta-leads', catchAsync(async (req, res) => {
  logger.info('Meta Lead Ads webhook received:', JSON.stringify(req.body).slice(0,200));
  // Parse Meta Lead Ads format
  const entry  = req.body?.entry?.[0];
  const change = entry?.changes?.[0]?.value;
  if (change?.leadgen_id) {
    logger.info(`Meta lead ID received: ${change.leadgen_id} — requires API fetch`);
  }
  res.sendStatus(200); // Always 200 to Meta
}));

// Meta webhook verification
router.get('/meta-leads', (req, res) => {
  const token = req.query['hub.verify_token'];
  if (token === process.env.META_VERIFY_TOKEN || token === 'mos_meta_verify') {
    res.send(req.query['hub.challenge']);
  } else {
    res.sendStatus(403);
  }
});

// IndiaMART webhook
router.post('/indiamart', catchAsync(async (req, res) => {
  const d = req.body;
  logger.info('IndiaMART enquiry received:', JSON.stringify(d).slice(0,200));
  const lead = await Lead.create({
    customerName:  d.SENDER_NAME   || d.name   || 'IndiaMART Enquiry',
    companyName:   d.SENDER_COMPANY|| d.company|| '',
    mobile:        d.SENDER_MOBILE || d.mobile || '',
    email:         d.SENDER_EMAIL  || d.email  || '',
    description:   d.QUERY_MESSAGE || d.message|| '',
    source:        'indiamart',
    dataSource:    'webhook',
    externalId:    d.UNIQUE_QUERY_ID || d.id || '',
  });
  res.status(200).json({ status:'success', leadId: lead.leadId });
}));

module.exports = router;
