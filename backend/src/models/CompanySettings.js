const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  key:         { type: String, required: true, unique: true },
  value:       { type: mongoose.Schema.Types.Mixed },
  group:       { type: String, enum: ['company','reporting','notifications','security','appearance','integrations'], default: 'company' },
  label:       { type: String },
  type:        { type: String, enum: ['string','number','boolean','json','color'], default: 'string' },
  updatedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('CompanySettings', settingsSchema);
