const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:       { type: String, enum: [
    'new_enquiry','lead_assigned','follow_up_due','lead_status_changed',
    'campaign_report','creative_approval','seo_deadline','report_generated',
    'api_sync_failure','monthly_report_ready','lead_converted','system_alert',
    'task_assigned','task_submitted','task_verified','task_rejected'
  ], required: true },
  title:      { type: String, required: true, trim: true },
  message:    { type: String, required: true, trim: true },
  link:       { type: String },
  isRead:     { type: Boolean, default: false },
  readAt:     { type: Date },
  priority:   { type: String, enum: ['low','medium','high','urgent'], default: 'medium' },
  metadata:   { type: mongoose.Schema.Types.Mixed },
  createdBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });
module.exports = mongoose.model('Notification', notificationSchema);
