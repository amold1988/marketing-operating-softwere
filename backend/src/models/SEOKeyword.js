const mongoose = require('mongoose');

const keywordSchema = new mongoose.Schema({
  project:        { type:mongoose.Schema.Types.ObjectId, ref:'SEOProject' },
  keyword:        { type:String, required:true, trim:true },
  targetUrl:      { type:String },
  searchLocation: { type:String, default:'India' },
  searchEngine:   { type:String, default:'Google' },
  // Rankings
  currentRanking: { type:Number },
  previousRanking:{ type:Number },
  bestRanking:    { type:Number },
  // Metrics
  searchVolume:   { type:Number },
  difficulty:     { type:Number },
  searchIntent:   { type:String, enum:['informational','navigational','transactional','commercial'], default:'informational' },
  status:         { type:String, enum:['tracking','improved','declined','new','dropped'], default:'tracking' },
  assignedTo:     { type:mongoose.Schema.Types.ObjectId, ref:'User' },
  lastUpdated:    { type:Date, default:Date.now },
  notes:          { type:String },
}, { timestamps:true });

keywordSchema.index({ project:1, keyword:1 });
keywordSchema.index({ currentRanking:1 });
module.exports = mongoose.model('SEOKeyword', keywordSchema);
