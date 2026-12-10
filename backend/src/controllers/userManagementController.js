const User         = require('../models/User');
const Lead         = require('../models/Lead');
const ActivityLog  = require('../models/ActivityLog');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync   = require('../utils/catchAsync');
const AppError     = require('../utils/appError');
const { generateToken } = require('../middleware/auth');

exports.getUsers = catchAsync(async (req, res) => {
  const { page=1, limit=20, role, search, isActive } = req.query;
  const filter = {};
  if (role)   filter.role     = { $in: role.split(',') };
  if (search) filter.$or      = [{ name: new RegExp(search,'i') }, { email: new RegExp(search,'i') }];
  if (isActive !== undefined && isActive !== 'all') filter.isActive = isActive !== 'false';
  const skip = (Number(page)-1)*Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ name:1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  // Attach lead counts
  const withStats = await Promise.all(users.map(async u => {
    const [assigned, converted] = await Promise.all([
      Lead.countDocuments({ assignedTo: u._id, isDuplicate:false }),
      Lead.countDocuments({ assignedTo: u._id, isDuplicate:false, isConverted:true }),
    ]);
    return { ...u.toObject(), stats: { assigned, converted } };
  }));
  paginated(res, withStats, total, page, limit);
});

exports.getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  const [assigned, converted, activities] = await Promise.all([
    Lead.countDocuments({ assignedTo: user._id, isDuplicate:false }),
    Lead.countDocuments({ assignedTo: user._id, isDuplicate:false, isConverted:true }),
    ActivityLog.find({ user: user._id }).sort({ createdAt:-1 }).limit(10),
  ]);
  success(res, { user, stats:{ assigned, converted }, recentActivity: activities });
});

exports.createUser = catchAsync(async (req, res) => {
  const existing = await User.findOne({ email: req.body.email });
  if (existing) throw new AppError('Email already registered', 400);
  const user = await User.create({ ...req.body, createdBy: req.user._id });
  await ActivityLog.create({ user: req.user._id, action:`Created user: ${user.email}`, module:'users', resourceId: user._id, resourceType:'User' });
  success(res, { user: user.toJSON() }, 'User created successfully', 201);
});

exports.updateUser = catchAsync(async (req, res, next) => {
  const { password, ...safeUpdate } = req.body; // Never update password via this endpoint
  const user = await User.findByIdAndUpdate(req.params.id, safeUpdate, { new:true, runValidators:true }).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  await ActivityLog.create({ user: req.user._id, action:`Updated user: ${user.email}`, module:'users', resourceId: user._id });
  success(res, { user });
});

exports.toggleUserStatus = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (user._id.equals(req.user._id)) throw new AppError('Cannot deactivate your own account', 400);
  user.isActive = !user.isActive;
  await user.save();
  await ActivityLog.create({ user: req.user._id, action:`${user.isActive?'Activated':'Deactivated'} user: ${user.email}`, module:'users' });
  success(res, { user: user.toJSON() }, `User ${user.isActive?'activated':'deactivated'}`);
});

exports.resetUserPassword = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) throw new AppError('Password must be at least 8 characters', 400);
  user.password = newPassword;
  await user.save();
  await ActivityLog.create({ user: req.user._id, action:`Reset password for: ${user.email}`, module:'users' });
  success(res, {}, 'Password reset successfully');
});

exports.getActivityLogs = catchAsync(async (req, res) => {
  const { page=1, limit=50, module, userId } = req.query;
  const filter = {};
  if (module) filter.module = module;
  if (userId) filter.user   = userId;
  const skip = (Number(page)-1)*Number(limit);
  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).populate('user','name email').sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
    ActivityLog.countDocuments(filter),
  ]);
  paginated(res, logs, total, page, limit);
});

exports.getUserRoles = catchAsync(async (req, res) => {
  const roles = [
    { value:'super_admin',         label:'Super Admin',         description:'Full system access — all modules, users, settings, integrations' },
    { value:'admin',               label:'Admin / Marketing Manager', description:'Manage marketing channels, campaigns, leads, employees and reports' },
    { value:'marketing_executive', label:'Marketing Executive', description:'Access assigned leads, tasks, campaign data and marketing activities' },
    { value:'designer',            label:'Designer',            description:'Manage creative requests, upload designs and update approval status' },
    { value:'management',          label:'Management / Boss',   description:'Read-only executive dashboard and approved report access' },
  ];
  success(res, { roles });
});
