const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  type:        { type: String, enum: ['meta_ads','google_ads','linkedin_ads','google_analytics','search_console','mailchimp','smtp','webhook','indiamart','other'], required: true },
  status:      { type: String, enum: ['connected','disconnected','error','pending'], default: 'disconnected' },
  config:      { type: mongoose.Schema.Types.Mixed, select: false }, // Credentials — never exposed to client
  lastSync:    { type: Date },
  lastError:   { type: String },
  syncEnabled: { type: Boolean, default: false },
  webhookUrl:  { type: String },
  notes:       { type: String },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Integration', integrationSchema);
