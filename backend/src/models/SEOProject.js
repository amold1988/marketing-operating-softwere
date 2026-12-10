const mongoose = require('mongoose');

const seoProjectSchema = new mongoose.Schema({
  name:          { type:String, required:true, trim:true },
  domain:        { type:String, trim:true },
  status:        { type:String, enum:['active','paused','completed'], default:'active' },
  assignedTo:    { type:mongoose.Schema.Types.ObjectId, ref:'User' },
  // Technical SEO snapshot
  healthScore:   { type:Number },
  indexedPages:  { type:Number },
  crawlErrors:   { type:Number },
  brokenLinks:   { type:Number },
  pageSpeed:     { type:Number },
  // GSC metrics (manual or API)
  organicClicks:    { type:Number, default:0 },
  organicImpressions:{ type:Number, default:0 },
  avgCtr:           { type:Number, default:0 },
  avgPosition:      { type:Number },
  organicLeads:     { type:Number, default:0 },
  // Backlinks
  totalBacklinks:   { type:Number, default:0 },
  referringDomains: { type:Number, default:0 },
  reportDate:       { type:Date, default:Date.now },
  notes:            { type:String },
  createdBy:        { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

module.exports = mongoose.model('SEOProject', seoProjectSchema);
