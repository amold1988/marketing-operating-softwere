const RolePermission = require('../models/RolePermission');
const User = require('../models/User');
const { DEFAULT_ROLES, PERMISSION_KEYS } = require('../config/defaultRoles');
const { getRolePermissions, clearPermissionCache } = require('../middleware/permission');
const { success } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

exports.getRoles = catchAsync(async (req, res) => {
  for (const def of DEFAULT_ROLES) {
    await RolePermission.updateOne({ role: def.role }, { $setOnInsert: def }, { upsert: true });
  }
  const roles = await RolePermission.find().lean();
  const counts = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  const countMap = Object.fromEntries(counts.map(c => [c._id, c.count]));
  const order = DEFAULT_ROLES.map(r => r.role);
  const out = [];
  for (const r of roles) out.push({ ...r, permissions: await getRolePermissions(r.role), userCount: countMap[r.role] || 0 });
  out.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
  success(res, { roles: out });
});

exports.updateRole = catchAsync(async (req, res) => {
  const { role } = req.params;
  const def = DEFAULT_ROLES.find(r => r.role === role);
  if (!def) throw new AppError('Unknown role', 404);
  if (role === 'super_admin') throw new AppError('Super Admin permissions cannot be changed', 400);
  const incoming = req.body.permissions;
  if (!incoming || typeof incoming !== 'object') throw new AppError('permissions object required', 400);

  // only known keys, only booleans
  const clean = {};
  PERMISSION_KEYS.forEach(k => { if (typeof incoming[k] === 'boolean') clean[k] = incoming[k]; });
  const set = Object.fromEntries(Object.entries(clean).map(([k, v]) => [`permissions.${k}`, v]));
  await RolePermission.updateOne({ role }, { $set: { ...set, updatedBy: req.user._id }, $setOnInsert: { label: def.label, description: def.description, color: def.color } }, { upsert: true });
  clearPermissionCache();
  success(res, { role, permissions: await getRolePermissions(role) }, 'Role permissions updated');
});

exports.getMyPermissions = catchAsync(async (req, res) => {
  success(res, { role: req.user.role, permissions: await getRolePermissions(req.user.role) });
});
