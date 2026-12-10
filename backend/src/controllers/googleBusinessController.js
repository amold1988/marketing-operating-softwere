const mongoose = require('mongoose');
const GBP = require('../models/GoogleBusinessProfile');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

const FIELDS = ['businessName','location','profileUrl','category','status','assignedManager','phone','website','address','description',
  'reportDate','profileViews','searchViews','mapsViews','websiteClicks','phoneCalls','directionRequests','totalReviews','avgRating',
  'reviewsReplied','photosCount','postsCount','notes'];
const pick = (obj) => Object.fromEntries(FIELDS.filter(k => obj[k] !== undefined && obj[k] !== '').map(k => [k, obj[k]]));
const load = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid id', 400);
  const doc = await GBP.findById(id);
  if (!doc) throw new AppError('Profile not found', 404);
  return doc;
};

exports.getAll = catchAsync(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = status ? { status } : {};
  const skip = (Number(page) - 1) * Number(limit);
  const [docs, total] = await Promise.all([
    GBP.find(filter).populate('assignedManager', 'name').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    GBP.countDocuments(filter),
  ]);
  paginated(res, docs, total, page, limit);
});
exports.getOne = catchAsync(async (req, res) => {
  await load(req.params.id);
  success(res, { profile: await GBP.findById(req.params.id).populate('assignedManager', 'name email') });
});
exports.create = catchAsync(async (req, res) => {
  const data = pick(req.body);
  if (!data.businessName) throw new AppError('Business name is required', 400);
  success(res, { profile: await GBP.create({ ...data, createdBy: req.user._id }) }, 'Profile created', 201);
});
exports.update = catchAsync(async (req, res) => {
  const doc = await load(req.params.id);
  Object.assign(doc, pick(req.body));
  await doc.save();
  success(res, { profile: doc });
});
exports.delete = catchAsync(async (req, res) => {
  const doc = await load(req.params.id);
  await doc.deleteOne();
  success(res, {}, 'Profile deleted');
});
exports.getSummary = catchAsync(async (req, res) => {
  const agg = await GBP.aggregate([{ $group: {
    _id: null, totalProfiles: { $sum: 1 }, totalViews: { $sum: '$profileViews' }, totalCalls: { $sum: '$phoneCalls' },
    totalClicks: { $sum: '$websiteClicks' }, totalReviews: { $sum: '$totalReviews' }, avgRating: { $avg: '$avgRating' },
    totalDirections: { $sum: '$directionRequests' } } }]);
  success(res, { summary: agg[0] || {} });
});
