const MetaService      = require('../services/integrations/metaService');
const GoogleService    = require('../services/integrations/googleService');
const IndiaMARTService = require('../services/integrations/indiamartService');
const Lead             = require('../models/Lead');
const DupSvc           = require('../services/duplicateDetection/duplicateService');
const NotifSvc         = require('../services/notifications/notificationService');
const User             = require('../models/User');
const { success }      = require('../utils/apiResponse');
const catchAsync       = require('../utils/catchAsync');

// ── Integration Status ────────────────────────────
exports.getStatus = catchAsync(async (req, res) => {
  success(res, {
    integrations: {
      meta_ads: {
        name:         'Meta Ads (Facebook/Instagram)',
        configured:   MetaService.isConfigured(),
        apiKey:       process.env.META_AD_ACCOUNT_ID ? '***configured***' : null,
        requiredVars: ['META_ACCESS_TOKEN','META_AD_ACCOUNT_ID'],
        docsUrl:      'https://developers.facebook.com/docs/marketing-api',
        features:     ['Campaign sync','Lead sync','Spend tracking','Impressions'],
      },
      google_ads: {
        name:         'Google Ads',
        configured:   GoogleService.isConfigured(),
        requiredVars: ['GOOGLE_ADS_DEVELOPER_TOKEN','GOOGLE_ADS_CUSTOMER_ID','GOOGLE_ADS_REFRESH_TOKEN'],
        docsUrl:      'https://developers.google.com/google-ads/api',
        features:     ['Campaign data','Keyword tracking','Conversion tracking'],
      },
      google_search_console: {
        name:         'Google Search Console',
        configured:   GoogleService.isGSCConfigured(),
        requiredVars: ['GSC_SITE_URL','GOOGLE_ADS_CLIENT_ID'],
        docsUrl:      'https://developers.google.com/webmaster-tools',
        features:     ['Keyword rankings','Organic clicks','CTR data'],
      },
      indiamart: {
        name:         'IndiaMART',
        configured:   IndiaMARTService.isConfigured(),
        requiredVars: ['INDIAMART_API_KEY','INDIAMART_MOBILE'],
        docsUrl:      'https://seller.indiamart.com/api',
        features:     ['Auto lead capture','Real-time sync'],
      },
      linkedin_ads: {
        name:         'LinkedIn Ads',
        configured:   !!(process.env.LINKEDIN_ACCESS_TOKEN),
        requiredVars: ['LINKEDIN_CLIENT_ID','LINKEDIN_CLIENT_SECRET','LINKEDIN_ACCESS_TOKEN'],
        docsUrl:      'https://learn.microsoft.com/en-us/linkedin/marketing',
        features:     ['Campaign data','Lead gen forms','B2B targeting'],
      },
      whatsapp: {
        name:         'WhatsApp Business API',
        configured:   !!(process.env.WHATSAPP_TOKEN),
        requiredVars: ['WHATSAPP_TOKEN','WHATSAPP_PHONE_NUMBER_ID'],
        docsUrl:      'https://developers.facebook.com/docs/whatsapp',
        features:     ['Lead capture via WhatsApp','Auto-reply'],
      },
      tawk_live_chat: {
        name:         'Tawk.to Live Chat',
        configured:   !!(process.env.TAWK_API_KEY),
        requiredVars: ['TAWK_API_KEY','TAWK_SITE_ID'],
        docsUrl:      'https://www.tawk.to/api',
        features:     ['Chat-to-lead conversion','Real-time visitor tracking'],
      },
      website_form: {
        name:         'Website Contact Form',
        configured:   true,
        requiredVars: [],
        webhookUrl:   `${process.env.CLIENT_URL?.replace('5173','5000')||'http://localhost:5000'}/api/webhooks/leads`,
        features:     ['Auto lead capture','Form submissions'],
      },
    },
  });
});

// ── Meta Ads: Sync Campaigns ──────────────────────
exports.syncMetaCampaigns = catchAsync(async (req, res) => {
  const result = await MetaService.getCampaigns();
  success(res, result, result.error ? 'Meta API error' : 'Meta campaigns fetched');
});

// ── Meta Ads: Sync Leads ──────────────────────────
exports.syncMetaLeads = catchAsync(async (req, res) => {
  const { formId } = req.query;
  if (!formId) return success(res, { error:'formId required', data:[] });

  const result = await MetaService.getLeads(formId);
  if (result.error) return success(res, result);

  // Save to MOS
  let imported = 0, duplicates = 0;
  const admins = await User.find({ role:{ $in:['super_admin','admin'] }, isActive:true }).select('_id email');

  for (const rawLead of result.data) {
    const mapped = MetaService.parseLeadFields(rawLead);
    const dupe   = await DupSvc.check(mapped);
    if (!dupe.isDuplicate) {
      const lead = await Lead.create({ ...mapped, createdBy: req.user._id });
      if (admins.length) await NotifSvc.newEnquiry(lead, admins.map(a=>a._id));
      imported++;
    } else { duplicates++; }
  }
  success(res, { imported, duplicates, total: result.data.length, live:true });
});

// ── IndiaMART: Sync Leads ─────────────────────────
exports.syncIndiaMARTLeads = catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;
  const fetched = await IndiaMARTService.fetchLeads(startDate, endDate);
  if (fetched.error) return success(res, { error: fetched.error, data:[] });

  const result = await IndiaMARTService.syncToMOS(fetched.data, req.user._id);
  success(res, { ...result, total: fetched.data.length, live:true }, 'IndiaMART leads synced');
});

// ── Google: Search Console Data ───────────────────
exports.getGSCData = catchAsync(async (req, res) => {
  const result = await GoogleService.getSearchConsoleData(
    process.env.GSC_SITE_URL, req.query.startDate, req.query.endDate
  );
  success(res, result);
});

// ── Webhook: Website Form Lead ────────────────────
exports.captureWebsiteLead = catchAsync(async (req, res) => {
  const data = req.body;
  const dupe = await DupSvc.check(data);

  const lead = await Lead.create({
    ...data,
    source:          data.source || 'website',
    marketingChannel:data.marketingChannel || 'direct',
    dataSource:      'webhook',
    isDuplicate:     dupe.isDuplicate,
    duplicateOf:     dupe.isDuplicate ? dupe.existingLead._id : undefined,
  });

  const admins = await User.find({ role:{ $in:['super_admin','admin'] }, isActive:true }).select('_id email');
  if (admins.length) {
    await NotifSvc.newEnquiry(lead, admins.map(a=>a._id));
    // Email notification to first admin
    try {
      const EmailSvc = require('../services/email/emailService');
      await EmailSvc.sendLeadNotification(admins[0].email, lead);
    } catch(e) {}
  }

  res.status(201).json({ success:true, leadId:lead.leadId, message:'Lead captured successfully' });
});

// ── Live Chat (Tawk.to) Lead ──────────────────────
exports.captureLiveChatLead = catchAsync(async (req, res) => {
  const { visitor, chat } = req.body;
  const data = {
    customerName:  visitor?.name || 'Live Chat Visitor',
    email:         visitor?.email || '',
    mobile:        visitor?.phone || '',
    description:   chat?.lastMessage || chat?.transcript || 'Live chat enquiry',
    source:        'website',
    marketingChannel:'direct',
    dataSource:    'webhook',
  };
  const dupe = await DupSvc.check(data);
  const lead = await Lead.create({ ...data, isDuplicate:dupe.isDuplicate });
  res.status(200).json({ success:true, leadId: lead.leadId });
});

// ── WhatsApp Webhook ──────────────────────────────
exports.captureWhatsAppLead = catchAsync(async (req, res) => {
  // WhatsApp Business API webhook format
  const entry  = req.body?.entry?.[0];
  const change = entry?.changes?.[0]?.value;
  const msg    = change?.messages?.[0];

  if (msg) {
    const contact = change?.contacts?.[0];
    const data = {
      customerName:  contact?.profile?.name || 'WhatsApp Contact',
      mobile:        msg.from,
      whatsapp:      msg.from,
      description:   msg.text?.body || 'WhatsApp enquiry',
      source:        'whatsapp',
      marketingChannel:'direct',
      dataSource:    'webhook',
    };
    const dupe = await DupSvc.check(data);
    if (!dupe.isDuplicate) await Lead.create(data);
  }
  res.sendStatus(200); // Always 200 to WhatsApp
});

// WhatsApp verification
exports.verifyWhatsApp = (req, res) => {
  if (req.query['hub.verify_token'] === process.env.WHATSAPP_VERIFY_TOKEN) {
    res.send(req.query['hub.challenge']);
  } else { res.sendStatus(403); }
};
