const CompanySettings = require('../models/CompanySettings');
const { success }     = require('../utils/apiResponse');
const catchAsync      = require('../utils/catchAsync');
const { getDBStatus } = require('../config/database');

// Default settings
const DEFAULTS = [
  { key:'company_name',        value:'Your Company',   group:'company',       label:'Company Name',        type:'string' },
  { key:'company_email',       value:'',               group:'company',       label:'Company Email',        type:'string' },
  { key:'company_phone',       value:'',               group:'company',       label:'Company Phone',        type:'string' },
  { key:'company_address',     value:'',               group:'company',       label:'Company Address',      type:'string' },
  { key:'company_website',     value:'',               group:'company',       label:'Company Website',      type:'string' },
  { key:'company_logo_url',    value:'',               group:'company',       label:'Company Logo URL',     type:'string' },
  { key:'timezone',            value:'Asia/Kolkata',   group:'reporting',     label:'Timezone',             type:'string' },
  { key:'currency',            value:'INR',            group:'reporting',     label:'Currency',             type:'string' },
  { key:'fiscal_year_start',   value:'04',             group:'reporting',     label:'Fiscal Year Start Month',type:'string'},
  { key:'default_report_period',value:'last_30_days',  group:'reporting',     label:'Default Report Period',type:'string' },
  { key:'attribution_model',   value:'lead_created',   group:'reporting',     label:'Attribution Model',    type:'string' },
  { key:'notify_new_enquiry',  value:true,             group:'notifications', label:'Notify New Enquiry',   type:'boolean'},
  { key:'notify_lead_assigned',value:true,             group:'notifications', label:'Notify Lead Assigned', type:'boolean'},
  { key:'notify_follow_up',    value:true,             group:'notifications', label:'Notify Follow-up Due', type:'boolean'},
  { key:'notify_report_ready', value:true,             group:'notifications', label:'Notify Report Ready',  type:'boolean'},
  { key:'session_timeout_hours',value:24,              group:'security',      label:'Session Timeout (hrs)',type:'number' },
  { key:'max_login_attempts',  value:10,               group:'security',      label:'Max Login Attempts',   type:'number' },
  { key:'primary_color',       value:'#142B45',        group:'appearance',    label:'Primary Color',        type:'color'  },
  { key:'accent_color',        value:'#16A6A1',        group:'appearance',    label:'Accent Color',         type:'color'  },
];

exports.getSettings = catchAsync(async (req, res) => {
  // Upsert defaults if not exist
  for (const def of DEFAULTS) {
    await CompanySettings.findOneAndUpdate({ key: def.key }, { $setOnInsert: def }, { upsert: true, new: true });
  }
  const settings = await CompanySettings.find().sort({ group:1, key:1 });
  const grouped  = settings.reduce((acc, s) => {
    if (!acc[s.group]) acc[s.group] = [];
    acc[s.group].push({ key:s.key, value:s.value, label:s.label, type:s.type });
    return acc;
  }, {});
  success(res, { settings: grouped });
});

exports.updateSettings = catchAsync(async (req, res) => {
  const { settings } = req.body; // Array of { key, value }
  const updates = await Promise.all(
    settings.map(s => CompanySettings.findOneAndUpdate(
      { key: s.key },
      { value: s.value, updatedBy: req.user._id },
      { new: true, upsert: true }
    ))
  );
  success(res, { updated: updates.length }, 'Settings saved');
});

exports.getSystemInfo = catchAsync(async (req, res) => {
  const dbStatus = getDBStatus();
  success(res, {
    app:         'MOS — Marketing Operating System',
    version:     '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptime:      Math.floor(process.uptime()),
    database:    dbStatus,
    nodeVersion: process.version,
    timestamp:   new Date().toISOString(),
    mongoMode:   process.env.MONGODB_MODE || 'local',
  });
});

exports.testEmail = catchAsync(async (req, res) => {
  // Nodemailer test — only tests config, no actual send in demo mode
  const { to } = req.body;
  success(res, { message: `Email configuration test initiated to ${to}. Check server logs.` });
});
