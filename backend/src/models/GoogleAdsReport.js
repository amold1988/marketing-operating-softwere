const mongoose = require('mongoose');

const googleSchema = new mongoose.Schema({
  reportDate:      { type:Date, required:true },
  campaign:        { type:mongoose.Schema.Types.ObjectId, ref:'Campaign' },
  campaignName:    { type:String, trim:true },
  campaignType:    { type:String, enum:['search','display','pmax','video','shopping','demand_gen','other'], default:'search' },
  status:          { type:String, enum:['enabled','paused','removed'], default:'enabled' },
  budget:          { type:Number, default:0 },
  amountSpent:     { type:Number, default:0 },
  impressions:     { type:Number, default:0 },
  clicks:          { type:Number, default:0 },
  ctr:             { type:Number, default:0 },
  avgCpc:          { type:Number, default:0 },
  conversions:     { type:Number, default:0 },
  conversionRate:  { type:Number, default:0 },
  costPerConversion:{ type:Number, default:0 },
  searchImprShare: { type:Number, default:0 },
  qualityScore:    { type:Number },
  // Keywords
  topKeywords:     [{ keyword:String, clicks:Number, impressions:Number, ctr:Number, avgCpc:Number }],
  dataSource:      { type:String, enum:['manual','csv','api'], default:'manual' },
  createdBy:       { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

googleSchema.index({ reportDate:-1 });
googleSchema.index({ campaign:1 });
module.exports = mongoose.model('GoogleAdsReport', googleSchema);
