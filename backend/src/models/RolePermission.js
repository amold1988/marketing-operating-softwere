const mongoose = require('mongoose');
const { PERMISSION_KEYS } = require('../config/defaultRoles');

const permFields = Object.fromEntries(PERMISSION_KEYS.map(k => [k, { type: Boolean, default: false }]));

const rolePermSchema = new mongoose.Schema({
  role:        { type: String, enum: ['super_admin','admin','marketing_executive','designer','management'], unique: true, required: true },
  label:       { type: String, required: true },
  description: { type: String },
  color:       { type: String, default: '#142B45' },
  permissions: permFields,
  updatedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('RolePermission', rolePermSchema);
