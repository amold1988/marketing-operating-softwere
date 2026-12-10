const SEOProject = require('../models/SEOProject');
const SEOKeyword = require('../models/SEOKeyword');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

// Projects
exports.getProjects = catchAsync(async (req, res) => {
  const projects = await SEOProject.find().populate('assignedTo','name').sort({ createdAt:-1 });
  success(res, { projects });
});

exports.createProject = catchAsync(async (req, res) => {
  const p = await SEOProject.create({ ...req.body, createdBy: req.user._id });
  success(res, { project: p }, 'SEO project created', 201);
});

exports.updateProject = catchAsync(async (req, res, next) => {
  const p = await SEOProject.findByIdAndUpdate(req.params.id, req.body, { new:true });
  if (!p) return next(new AppError('Project not found', 404));
  success(res, { project: p });
});

// Keywords
exports.getKeywords = catchAsync(async (req, res) => {
  const { page=1, limit=50, project, status, intent } = req.query;
  const filter = {};
  if (project) filter.project = project;
  if (status)  filter.status  = status;
  if (intent)  filter.searchIntent = intent;
  const skip = (Number(page)-1)*Number(limit);
  const [keywords, total] = await Promise.all([
    SEOKeyword.find(filter).populate('assignedTo','name').sort({ currentRanking:1 }).skip(skip).limit(Number(limit)),
    SEOKeyword.countDocuments(filter),
  ]);
  paginated(res, keywords, total, page, limit);
});

exports.createKeyword = catchAsync(async (req, res) => {
  const kw = await SEOKeyword.create({ ...req.body });
  success(res, { keyword: kw }, 'Keyword added', 201);
});

exports.updateKeyword = catchAsync(async (req, res, next) => {
  const body = { ...req.body, lastUpdated: new Date() };
  // Auto-set status based on ranking change
  if (body.currentRanking && body.previousRanking) {
    if (body.currentRanking < body.previousRanking)      body.status = 'improved';
    else if (body.currentRanking > body.previousRanking) body.status = 'declined';
  }
  const kw = await SEOKeyword.findByIdAndUpdate(req.params.id, body, { new:true });
  if (!kw) return next(new AppError('Keyword not found', 404));
  success(res, { keyword: kw });
});

exports.deleteKeyword = catchAsync(async (req, res, next) => {
  const kw = await SEOKeyword.findById(req.params.id);
  if (!kw) return next(new AppError('Keyword not found', 404));
  await kw.deleteOne();
  success(res, {}, 'Keyword deleted');
});

exports.getKeywordStats = catchAsync(async (req, res) => {
  const stats = await SEOKeyword.aggregate([
    { $group: {
        _id: '$status',
        count: { $sum:1 },
        avgRanking: { $avg:'$currentRanking' },
        totalVolume: { $sum:{ $ifNull:['$searchVolume',0] } },
    }},
  ]);
  const top10 = await SEOKeyword.find({ currentRanking:{ $lte:10 }, currentRanking:{ $exists:true } }).sort({ currentRanking:1 }).limit(10);
  success(res, { stats, top10 });
});
