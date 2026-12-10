const User = require('../models/User');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getUsers = catchAsync(async (req, res) => {
  const { page=1, limit=50, role, search, isActive=true } = req.query;
  const filter = {};
  if (isActive !== 'all') filter.isActive = isActive !== 'false';
  if (role)   { filter.role = { $in: role.split(',') }; }
  if (search) filter.$or = [{ name: new RegExp(search,'i') }, { email: new RegExp(search,'i') }];
  const skip = (Number(page)-1)*Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ name:1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  paginated(res, users, total, page, limit);
});

exports.getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  success(res, { user });
});

exports.createUser = catchAsync(async (req, res) => {
  const user = await User.create({ ...req.body, createdBy: req.user._id });
  success(res, { user }, 'User created', 201);
});

exports.updateUser = catchAsync(async (req, res, next) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true }).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  success(res, { user });
});

exports.deleteUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  user.isActive = false;
  await user.save();
  success(res, {}, 'User deactivated');
});
