const SocialMediaPost = require('../models/SocialMediaPost');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

exports.getAll = catchAsync(async (req, res) => {
  const { page=1, limit=25, platform, status } = req.query;
  const filter = {};
  if (platform) filter.platform = platform;
  if (status)   filter.status   = status;
  const skip = (Number(page)-1)*Number(limit);
  const [docs, total] = await Promise.all([
    SocialMediaPost.find(filter).populate('createdBy','name').sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
    SocialMediaPost.countDocuments(filter),
  ]);
  paginated(res, docs, total, page, limit);
});

exports.getOne = catchAsync(async (req, res, next) => {
  const doc = await SocialMediaPost.findById(req.params.id);
  if (!doc) return next(new AppError('Post not found', 404));
  success(res, { post: doc });
});

exports.create = catchAsync(async (req, res) => {
  const doc = await SocialMediaPost.create({ ...req.body, createdBy: req.user._id });
  success(res, { post: doc }, 'Post created', 201);
});

exports.update = catchAsync(async (req, res, next) => {
  const body = { ...req.body };
  if (body.reach && body.likes && body.comments && body.shares) {
    const eng = body.likes + body.comments + body.shares + (body.saves||0);
    body.engagementRate = parseFloat(((eng / body.reach)*100).toFixed(2));
  }
  const doc = await SocialMediaPost.findByIdAndUpdate(req.params.id, body, { new:true });
  if (!doc) return next(new AppError('Post not found', 404));
  success(res, { post: doc });
});

exports.delete = catchAsync(async (req, res, next) => {
  const doc = await SocialMediaPost.findById(req.params.id);
  if (!doc) return next(new AppError('Post not found', 404));
  await doc.deleteOne();
  success(res, {}, 'Post deleted');
});

exports.getSummary = catchAsync(async (req, res) => {
  const summary = await SocialMediaPost.aggregate([
    { $match: { status:'published' } },
    { $group: {
        _id: '$platform',
        posts: { $sum:1 },
        reach: { $sum:'$reach' },
        impressions: { $sum:'$impressions' },
        likes: { $sum:'$likes' },
        comments: { $sum:'$comments' },
        shares: { $sum:'$shares' },
        linkClicks: { $sum:'$linkClicks' },
    }},
    { $sort: { reach:-1 } },
  ]);
  success(res, { summary });
});
