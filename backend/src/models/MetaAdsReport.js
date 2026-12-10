const mongoose = require('mongoose');

const metaSchema = new mongoose.Schema({
  reportDate:    { type:Date, required:true },
  campaign:      { type:mongoose.Schema.Types.ObjectId, ref:'Campaign' },
  campaignName:  { type:String, trim:true },
  campaignId_ext:{ type:String }, // Facebook Campaign ID
  adSet:         { type:String, trim:true },
  adName:        { type:String, trim:true },
  objective:     { type:String },
  status:        { type:String, enum:['active','paused','deleted','archived'], default:'active' },
  // Budget
  dailyBudget:   { type:Number, default:0 },
  totalBudget:   { type:Number, default:0 },
  amountSpent:   { type:Number, default:0 },
  // Reach & Delivery
  impressions:   { type:Number, default:0 },
  reach:         { type:Number, default:0 },
  frequency:     { type:Number, default:0 },
  // Clicks
  linkClicks:    { type:Number, default:0 },
  ctr:           { type:Number, default:0 },
  cpc:           { type:Number, default:0 },
  cpm:           { type:Number, default:0 },
  // Leads & Conversions
  leads:         { type:Number, default:0 },
  landingPageViews:{ type:Number, default:0 },
  conversions:   { type:Number, default:0 },
  costPerLead:   { type:Number, default:0 },
  costPerConversion:{ type:Number, default:0 },
  // Engagement
  postEngagement:{ type:Number, default:0 },
  pageEngagement:{ type:Number, default:0 },
  // Audience
  targetLocation:{ type:String },
  targetAudience:{ type:String },
  placement:     { type:String },
  dataSource:    { type:String, enum:['manual','csv','api'], default:'manual' },
  importBatch:   { type:mongoose.Schema.Types.ObjectId, ref:'ImportBatch' },
  createdBy:     { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

metaSchema.index({ reportDate:-1 });
metaSchema.index({ campaign:1 });
module.exports = mongoose.model('MetaAdsReport', metaSchema);
