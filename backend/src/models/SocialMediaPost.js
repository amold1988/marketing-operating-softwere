const mongoose = require('mongoose');

const socialSchema = new mongoose.Schema({
  platform:       { type:String, enum:['facebook','instagram','linkedin','youtube','twitter','pinterest','other'], required:true },
  type:           { type:String, enum:['post','reel','story','video','carousel'], default:'post' },
  status:         { type:String, enum:['draft','scheduled','published','failed'], default:'draft' },
  caption:        { type:String, trim:true },
  hashtags:       [{ type:String }],
  postUrl:        { type:String },
  scheduledAt:    { type:Date },
  publishedAt:    { type:Date },
  // Metrics
  reach:          { type:Number, default:0 },
  impressions:    { type:Number, default:0 },
  likes:          { type:Number, default:0 },
  comments:       { type:Number, default:0 },
  shares:         { type:Number, default:0 },
  saves:          { type:Number, default:0 },
  videoViews:     { type:Number, default:0 },
  linkClicks:     { type:Number, default:0 },
  engagementRate: { type:Number, default:0 },
  // Followers
  followersGained:{ type:Number, default:0 },
  // Creative
  creativeRef:    { type:String },
  campaign:       { type:mongoose.Schema.Types.ObjectId, ref:'Campaign' },
  approvedBy:     { type:mongoose.Schema.Types.ObjectId, ref:'User' },
  approvalStatus: { type:String, enum:['pending','approved','rejected'], default:'pending' },
  createdBy:      { type:mongoose.Schema.Types.ObjectId, ref:'User' },
}, { timestamps:true });

socialSchema.index({ platform:1, publishedAt:-1 });
module.exports = mongoose.model('SocialMediaPost', socialSchema);
