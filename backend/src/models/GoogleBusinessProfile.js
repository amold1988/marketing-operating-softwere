const mongoose = require('mongoose');

const gbpSchema = new mongoose.Schema({
  businessName:     { type: String, required: true, trim: true },
  location:         { type: String, trim: true },
  profileUrl:       { type: String, trim: true },
  category:         { type: String, trim: true },
  status:           { type: String, enum: ['active','inactive','pending'], default: 'active' },
  assignedManager:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  phone:            { type: String, trim: true },
  website:          { type: String, trim: true },
  address:          { type: String, trim: true },
  description:      { type: String, trim: true },
  reportDate:       { type: Date, default: Date.now },
  profileViews:     { type: Number, default: 0, min: 0 },
  searchViews:      { type: Number, default: 0, min: 0 },
  mapsViews:        { type: Number, default: 0, min: 0 },
  websiteClicks:    { type: Number, default: 0, min: 0 },
  phoneCalls:       { type: Number, default: 0, min: 0 },
  directionRequests:{ type: Number, default: 0, min: 0 },
  totalReviews:     { type: Number, default: 0, min: 0 },
  avgRating:        { type: Number, default: 0, min: 0, max: 5 },
  reviewsReplied:   { type: Number, default: 0, min: 0 },
  photosCount:      { type: Number, default: 0, min: 0 },
  postsCount:       { type: Number, default: 0, min: 0 },
  dataSource:       { type: String, enum: ['manual','api'], default: 'manual' },
  notes:            { type: String },
  createdBy:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

gbpSchema.index({ reportDate: -1 });
module.exports = mongoose.model('GoogleBusinessProfile', gbpSchema);
