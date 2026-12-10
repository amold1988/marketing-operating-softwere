const mongoose = require('mongoose');

const linkedinSchema = new mongoose.Schema({
  reportDate:      { type:Date, required:true },
  campaign:        { type:mongoose.Schema.Types.ObjectId, ref:'Campaign' },
  campaignName:    { type:String, trim:true },
  campaignGroup:   { type:String },
  objective:       { type:String },
  targetIndustry:  { type:String },
  jobTitles:       { type:String },
  companySize:     { type:String },
  location:        { type:String },
  budget:          { type:Number, default:0 },
  amountSpent:     { type:Number, default:0 },
  impressions:     { type:Number, default:0 },
  clicks:          { type:Number, default:0 },
  ctr:             { type:Number, default:0 },
  cpc:             { type:Number, default:0 },
  leads:           { type:Number, default:0 },
  leadFormSubmits: { type:Number, default:0 },
  conversionRate:  { type:Number, default:0 },
  cpl:             { type:Number, default:0 },
  dataSource:      { type:String, enum:['manual','csv','api'], default:'manual' },
  createdBy:       { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

linkedinSchema.index({ reportDate:-1 });
module.exports = mongoose.model('LinkedInAdsReport', linkedinSchema);
