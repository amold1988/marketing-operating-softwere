const mongoose = require('mongoose');
const crypto   = require('crypto');

const taskSchema = new mongoose.Schema({
  taskId:      { type: String, default: () => `TSK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`, unique: true },
  title:       { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  category:    { type: String, enum: ['lead_followup','campaign','content','design','seo','reporting','meeting','admin','other'], default: 'other' },
  priority:    { type: String, enum: ['low','medium','high','urgent'], default: 'medium' },
  // pending -> in_progress -> pending_verification -> verified | rejected -> (resubmit) pending_verification
  status:      { type: String, enum: ['pending','in_progress','pending_verification','verified','rejected','completed','cancelled'], default: 'pending' },
  assignedTo:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate:     { type: Date, required: true },
  startedAt:   { type: Date },
  completedAt: { type: Date },
  verifiedAt:  { type: Date },
  relatedLead:     { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  relatedCampaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  completionNote:  { type: String },
  verificationRequired: { type: Boolean, default: true },
  verifiedBy:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verificationNote: { type: String },
  rejectionReason:  { type: String },
  resubmitCount:    { type: Number, default: 0 },
  scoreAwarded: { type: Number, default: 0, min: 0 },
  maxScore:     { type: Number, default: 10, min: 1, max: 100 },
  comments: [{
    text:     { type: String },
    by:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at:       { type: Date, default: Date.now },
    isSystem: { type: Boolean, default: false },
  }],
  tags: [{ type: String }],
}, { timestamps: true });

taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ status: 1 });
module.exports = mongoose.model('Task', taskSchema);
