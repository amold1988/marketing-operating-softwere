const mongoose = require('mongoose');

const importBatchSchema = new mongoose.Schema({
  batchId:      { type: String, default: () => `IMP-${Date.now().toString(36).toUpperCase()}`, unique: true },
  type:         { type: String, enum: ['leads','expenses','campaigns'], required: true },
  source:       { type: String, enum: ['csv','excel','api'], required: true },
  fileName:     { type: String },
  totalRows:    { type: Number, default: 0 },
  imported:     { type: Number, default: 0 },
  skipped:      { type: Number, default: 0 },
  duplicates:   { type: Number, default: 0 },
  errors:       [{ row: Number, message: String }],
  status:       { type: String, enum: ['pending','processing','completed','failed'], default: 'pending' },
  importedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('ImportBatch', importBatchSchema);
