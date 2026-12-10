const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action:     { type: String, required: true },
  module:     { type: String, enum: ['auth','leads','campaigns','reports','users','settings','channels','system'], required: true },
  resourceId: { type: String },
  resourceType:{ type: String },
  details:    { type: mongoose.Schema.Types.Mixed },
  ip:         { type: String },
  userAgent:  { type: String },
  status:     { type: String, enum: ['success','failure'], default: 'success' },
}, { timestamps: true });

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ module: 1, createdAt: -1 });
activityLogSchema.index({ createdAt: -1 });
module.exports = mongoose.model('ActivityLog', activityLogSchema);
