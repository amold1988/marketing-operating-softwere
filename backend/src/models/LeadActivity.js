const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  lead:       { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  type:       { type: String, enum: [
    'created','updated','assigned','reassigned','call','email_sent','whatsapp',
    'meeting','status_changed','quotation_sent','converted','lost','note','follow_up_set'
  ], required: true },
  note:       { type: String, trim: true },
  oldValue:   { type: mongoose.Schema.Types.Mixed },
  newValue:   { type: mongoose.Schema.Types.Mixed },
  performedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

activitySchema.index({ lead: 1, createdAt: -1 });
module.exports = mongoose.model('LeadActivity', activitySchema);
