const mongoose = require('mongoose');
const crypto   = require('crypto');

const creativeSchema = new mongoose.Schema({
  creativeId:   { type: String, default: () => `CRE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`, unique: true },
  title:        { type: String, required: true, trim: true },
  platform:     { type: String, enum: ['meta_ads','google_ads','linkedin_ads','website','social_media','instagram','facebook','email','brochure','other'], required: true },
  type:         { type: String, enum: ['image','video','carousel','story','reel','banner','logo','brochure','flyer','other'], required: true },
  campaign:     { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  dimensions:   { type: String, trim: true },
  aspectRatio:  { type: String, trim: true },
  fileFormat:   { type: String, trim: true },
  quantity:     { type: Number, default: 1, min: 1 },
  contentCopy:  { type: String, trim: true },
  referenceUrl: { type: String, trim: true },
  deadline:     { type: Date, required: true },
  priority:     { type: String, enum: ['low','medium','high','urgent'], default: 'medium' },
  status:       { type: String, enum: ['requested','assigned','in_progress','draft_submitted','changes_requested','approved','published','rejected'], default: 'requested' },
  assignedDesigner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedAt:   { type: Date },
  requestedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt:   { type: Date },
  revisionNotes:{ type: String },
  revisionCount:{ type: Number, default: 0 },
  history: [{
    status: String, note: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

creativeSchema.index({ status: 1, deadline: 1 });
creativeSchema.index({ assignedDesigner: 1 });
module.exports = mongoose.model('CreativeRequest', creativeSchema);
