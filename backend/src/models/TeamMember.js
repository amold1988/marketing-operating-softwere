const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  designation: { type: String, trim: true },
  department:  { type: String, enum: ['marketing','sales','design','seo','content','social_media','management','other'], default: 'marketing' },
  reportingTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  joiningDate: { type: Date },
  skills:      [{ type: String, trim: true }],
  targets: {
    monthlyLeads:       { type: Number, default: 0, min: 0 },
    monthlyConversions: { type: Number, default: 0, min: 0 },
    monthlyRevenue:     { type: Number, default: 0, min: 0 },
  },
  isActive:    { type: Boolean, default: true },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
// NOTE: performance numbers (leads, conversions, task score) are computed LIVE from
// Leads and Tasks, so they can never go stale.

module.exports = mongoose.model('TeamMember', teamSchema);
