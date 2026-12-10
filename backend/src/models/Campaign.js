const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  campaignId:     { type:String, default:()=>`CMP-${Date.now().toString(36).toUpperCase()}`, unique:true },
  name:           { type:String, required:true, trim:true },
  channel:        { type:String, enum:['meta_ads','google_ads','linkedin_ads','email_marketing','social_media','seo','google_business','other'], required:true },
  objective:      { type:String, trim:true },
  status:         { type:String, enum:['draft','active','paused','completed','cancelled'], default:'draft' },
  owner:          { type:mongoose.Schema.Types.ObjectId, ref:'User' },
  startDate:      { type:Date },
  endDate:        { type:Date },
  approvedBudget: { type:Number, default:0 },
  actualSpend:    { type:Number, default:0 },
  targetLeads:    { type:Number, default:0 },
  actualLeads:    { type:Number, default:0 },
  qualifiedLeads: { type:Number, default:0 },
  conversions:    { type:Number, default:0 },
  revenue:        { type:Number, default:0 },
  // Platform metrics (synced from ads platforms)
  impressions:    { type:Number, default:0 },
  clicks:         { type:Number, default:0 },
  platformLeads:  { type:Number, default:0 },
  // Attribution
  landingPages:   [{ type:String }],
  utmSource:      { type:String },
  utmMedium:      { type:String },
  utmCampaign:    { type:String },
  externalId:     { type:String }, // Platform campaign ID
  notes:          { type:String },
  createdBy:      { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

campaignSchema.index({ channel:1, status:1 });
campaignSchema.index({ startDate:-1 });
campaignSchema.index({ name:'text' });
module.exports = mongoose.model('Campaign', campaignSchema);
