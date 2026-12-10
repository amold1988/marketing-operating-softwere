const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  campaign:    { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  channel:     { type: String, required: true,
    enum: ['meta_ads','google_ads','linkedin_ads','email_marketing','social_media','seo','google_business','other'] },
  amount:      { type: Number, required: true, min: 0 },
  currency:    { type: String, default: 'INR' },
  date:        { type: Date, required: true },
  description: { type: String, trim: true },
  invoiceRef:  { type: String, trim: true },
  dataSource:  { type: String, enum: ['manual','import','api'], default: 'manual' },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

expenseSchema.index({ channel: 1, date: -1 });
expenseSchema.index({ campaign: 1 });
expenseSchema.index({ date: -1 });
module.exports = mongoose.model('MarketingExpense', expenseSchema);
