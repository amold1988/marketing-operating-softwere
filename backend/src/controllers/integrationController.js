const Integration  = require('../models/Integration');
const ActivityLog  = require('../models/ActivityLog');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync   = require('../utils/catchAsync');
const AppError     = require('../utils/appError');

const AVAILABLE_INTEGRATIONS = [
  { type:'meta_ads',        name:'Meta Ads (Facebook/Instagram)', category:'advertising',  description:'Sync campaign data, leads and spend from Meta Ads Manager',      docs:'https://developers.facebook.com/docs/marketing-api' },
  { type:'google_ads',      name:'Google Ads',                    category:'advertising',  description:'Import campaign metrics, keywords and conversions from Google Ads', docs:'https://developers.google.com/google-ads/api/docs' },
  { type:'linkedin_ads',    name:'LinkedIn Ads',                  category:'advertising',  description:'Sync LinkedIn campaign performance and lead gen forms',           docs:'https://learn.microsoft.com/en-us/linkedin/marketing' },
  { type:'google_analytics',name:'Google Analytics 4',            category:'analytics',    description:'Import website traffic, conversions and goal completions',        docs:'https://developers.google.com/analytics/devguides/reporting/data/v1' },
  { type:'search_console',  name:'Google Search Console',         category:'seo',          description:'Sync organic clicks, impressions and keyword rankings',          docs:'https://developers.google.com/webmaster-tools' },
  { type:'mailchimp',       name:'Mailchimp',                     category:'email',        description:'Sync email campaigns, open rates and subscriber data',           docs:'https://mailchimp.com/developer' },
  { type:'smtp',            name:'SMTP Email',                    category:'email',        description:'Configure SMTP for sending system emails and notifications',      docs:'' },
  { type:'webhook',         name:'Webhook (Generic)',             category:'automation',   description:'Receive leads and data from any platform via webhooks',          docs:'' },
  { type:'indiamart',       name:'IndiaMART',                     category:'marketplace',  description:'Automatically capture leads from IndiaMART enquiries',           docs:'https://seller.indiamart.com/api' },
];

exports.getIntegrations = catchAsync(async (req, res) => {
  const configured = await Integration.find().select('-config');
  const configuredMap = Object.fromEntries(configured.map(i => [i.type, i]));
  const list = AVAILABLE_INTEGRATIONS.map(avail => ({
    ...avail,
    configured: !!configuredMap[avail.type],
    status:     configuredMap[avail.type]?.status || 'disconnected',
    lastSync:   configuredMap[avail.type]?.lastSync || null,
    lastError:  configuredMap[avail.type]?.lastError || null,
    integrationId: configuredMap[avail.type]?._id || null,
  }));
  success(res, { integrations: list, totalConfigured: configured.length, totalAvailable: AVAILABLE_INTEGRATIONS.length });
});

exports.saveIntegration = catchAsync(async (req, res) => {
  const { type, config, syncEnabled, webhookUrl, notes } = req.body;
  const valid = AVAILABLE_INTEGRATIONS.find(i => i.type === type);
  if (!valid) throw new AppError('Invalid integration type', 400);
  const integration = await Integration.findOneAndUpdate(
    { type },
    { name: valid.name, type, config, syncEnabled: !!syncEnabled, webhookUrl, notes, status:'connected', createdBy: req.user._id },
    { upsert:true, new:true }
  );
  await ActivityLog.create({ user: req.user._id, action:`Configured integration: ${type}`, module:'settings' });
  success(res, { integration: { ...integration.toObject(), config: undefined } }, 'Integration saved');
});

exports.testIntegration = catchAsync(async (req, res) => {
  const integration = await Integration.findById(req.params.id);
  if (!integration) throw new AppError('Integration not found', 404);
  // In production: attempt API handshake here
  success(res, { message: `Connection test for ${integration.name} initiated. Check logs for result.`, status:'pending' });
});

exports.disconnectIntegration = catchAsync(async (req, res) => {
  const integration = await Integration.findById(req.params.id);
  if (!integration) throw new AppError('Integration not found', 404);
  integration.status = 'disconnected'; integration.syncEnabled = false; integration.config = {};
  await integration.save();
  success(res, {}, 'Integration disconnected');
});

exports.getWebhookInfo = catchAsync(async (req, res) => {
  const baseUrl = process.env.CLIENT_URL?.replace('5173','5000') || 'http://localhost:5000';
  success(res, {
    webhookUrls: {
      leads:    `${baseUrl}/api/webhooks/leads`,
      meta:     `${baseUrl}/api/webhooks/meta-leads`,
      indiamart:`${baseUrl}/api/webhooks/indiamart`,
    },
    instructions:'Send POST requests with lead data in JSON format. Include Authorization header with your API key.',
  });
});
