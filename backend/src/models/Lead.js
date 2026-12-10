const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const leadSchema = new mongoose.Schema({
  leadId:         { type: String, default: () => `MOS-${Date.now().toString(36).toUpperCase()}`, unique: true },
  enquiryDate:    { type: Date, default: Date.now },

  // Contact Info
  customerName:   { type: String, required: true, trim: true },
  companyName:    { type: String, trim: true },
  contactPerson:  { type: String, trim: true },
  mobile:         { type: String, trim: true },
  whatsapp:       { type: String, trim: true },
  email:          { type: String, lowercase: true, trim: true },
  country:        { type: String, trim: true, default: 'India' },
  state:          { type: String, trim: true },
  city:           { type: String, trim: true },
  website:        { type: String, trim: true },

  // Product/Service
  productService: { type: String, trim: true },
  description:    { type: String, trim: true },
  expectedBudget: { type: Number },

  // Source & Attribution
  source:         { type: String, enum: [
    'website','contact_form','meta_ads','instagram','google_ads','linkedin',
    'indiamart','exportersindia','whatsapp','email','phone','social_media',
    'google_business','seo_organic','referral','walk_in','manual','csv_import','other'
  ], default: 'manual' },
  marketingChannel: { type: String, enum: ['meta_ads','google_ads','linkedin_ads','email_marketing','social_media','seo','google_business','direct','other'] },
  campaignId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  campaignName:   { type: String, trim: true },
  adSet:          { type: String, trim: true },
  adName:         { type: String, trim: true },
  landingPage:    { type: String, trim: true },

  // UTM
  utmSource:      { type: String, trim: true },
  utmMedium:      { type: String, trim: true },
  utmCampaign:    { type: String, trim: true },
  utmContent:     { type: String, trim: true },
  utmTerm:        { type: String, trim: true },

  // Pipeline
  status:         { type: String, enum: [
    'new','verified','assigned','contacted','follow_up_pending','qualified',
    'requirement_received','quotation_preparation','quotation_sent',
    'negotiation','converted','lost','on_hold'
  ], default: 'new' },
  priority:       { type: String, enum: ['low','medium','high','urgent'], default: 'medium' },

  // Assignment
  assignedTo:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedAt:     { type: Date },
  nextFollowUp:   { type: Date },
  remarks:        { type: String, trim: true },

  // Duplicate
  isDuplicate:    { type: Boolean, default: false },
  duplicateOf:    { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  mergedWith:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lead' }],
  externalId:     { type: String, trim: true },

  // Conversion
  isConverted:    { type: Boolean, default: false },
  convertedAt:    { type: Date },
  conversionValue:{ type: Number },

  // Data quality
  dataSource:     { type: String, enum: ['manual','csv','excel','api','webhook','form'], default: 'manual' },
  importBatch:    { type: mongoose.Schema.Types.ObjectId, ref: 'ImportBatch' },
  verifiedAt:     { type: Date },

  attachments:    [{ name: String, url: String, size: Number, type: String }],
  createdBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Indexes
leadSchema.index({ mobile: 1 });
leadSchema.index({ email: 1 });
leadSchema.index({ status: 1 });
leadSchema.index({ source: 1 });
leadSchema.index({ marketingChannel: 1 });
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ enquiryDate: -1 });
leadSchema.index({ isDuplicate: 1 });
leadSchema.index({ campaignId: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ customerName: 'text', companyName: 'text', email: 'text', mobile: 'text' });

module.exports = mongoose.model('Lead', leadSchema);
