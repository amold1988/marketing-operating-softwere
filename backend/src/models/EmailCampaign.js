const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  name:            { type:String, required:true, trim:true },
  subject:         { type:String, trim:true },
  status:          { type:String, enum:['draft','scheduled','sent','cancelled'], default:'draft' },
  type:            { type:String, enum:['newsletter','promotional','follow_up','drip','transactional'], default:'promotional' },
  scheduledAt:     { type:Date },
  sentAt:          { type:Date },
  // List
  totalRecipients: { type:Number, default:0 },
  // Delivery metrics
  sent:            { type:Number, default:0 },
  delivered:       { type:Number, default:0 },
  bounced:         { type:Number, default:0 },
  failed:          { type:Number, default:0 },
  // Engagement
  opened:          { type:Number, default:0 },
  clicked:         { type:Number, default:0 },
  unsubscribed:    { type:Number, default:0 },
  replied:         { type:Number, default:0 },
  // Conversion
  enquiries:       { type:Number, default:0 },
  conversions:     { type:Number, default:0 },
  // Rates (computed but stored for fast queries)
  openRate:        { type:Number, default:0 },
  clickRate:       { type:Number, default:0 },
  bounceRate:      { type:Number, default:0 },
  // UTM
  utmSource:       { type:String, default:'email' },
  utmMedium:       { type:String, default:'email' },
  utmCampaign:     { type:String },
  campaign:        { type:mongoose.Schema.Types.ObjectId, ref:'Campaign' },
  templateName:    { type:String },
  notes:           { type:String },
  createdBy:       { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

emailSchema.index({ status:1, sentAt:-1 });
module.exports = mongoose.model('EmailCampaign', emailSchema);
