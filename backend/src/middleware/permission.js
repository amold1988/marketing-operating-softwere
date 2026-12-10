const RolePermission = require('../models/RolePermission');
const { PERMISSION_KEYS, DEFAULT_ROLES } = require('../config/defaultRoles');
const AppError   = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

const TTL = 15 * 1000;
const cache = { at: 0, map: {} };

const loadMap = async () => {
  if (Date.now() - cache.at < TTL) return cache.map;
  const map = {};
  DEFAULT_ROLES.forEach(r => { map[r.role] = { ...r.permissions }; });
  const docs = await RolePermission.find().lean();
  docs.forEach(d => { map[d.role] = { ...(map[d.role] || {}), ...(d.permissions || {}) }; });
  cache.map = map; cache.at = Date.now();
  return map;
};

const clearPermissionCache = () => { cache.at = 0; };

// Effective permissions for a role (defaults overlaid with whatever Super Admin saved)
const getRolePermissions = async (role) => {
  if (role === 'super_admin') return Object.fromEntries(PERMISSION_KEYS.map(k => [k, true]));
  const map = await loadMap();
  return map[role] || {};
};

const can = async (role, key) => {
  if (role === 'super_admin') return true;
  const map = await loadMap();
  return !!(map[role] && map[role][key]);
};

// requirePermission('a','b')  -> allowed if the user's role has ANY of the listed permissions
const requirePermission = (...keys) => catchAsync(async (req, res, next) => {
  for (const k of keys) { if (await can(req.user.role, k)) return next(); }
  return next(new AppError('You do not have permission to perform this action', 403));
});

module.exports = { can, getRolePermissions, requirePermission, clearPermissionCache };
