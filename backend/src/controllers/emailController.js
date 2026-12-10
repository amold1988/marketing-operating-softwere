const EmailCampaign = require('../models/EmailCampaign');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

exports.getAll = catchAsync(async (req, res) => {
  const { page=1, limit=25, status } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const skip = (Number(page)-1)*Number(limit);
  const [docs, total] = await Promise.all([
    EmailCampaign.find(filter).populate('createdBy','name').sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
    EmailCampaign.countDocuments(filter),
  ]);
  paginated(res, docs, total, page, limit);
});

exports.getOne = catchAsync(async (req, res, next) => {
  const doc = await EmailCampaign.findById(req.params.id).populate('campaign','name');
  if (!doc) return next(new AppError('Email campaign not found', 404));
  success(res, { campaign: doc });
});

exports.create = catchAsync(async (req, res) => {
  const doc = await EmailCampaign.create({ ...req.body, createdBy: req.user._id });
  success(res, { campaign: doc }, 'Email campaign created', 201);
});

exports.update = catchAsync(async (req, res, next) => {
  // Auto-compute rates
  const body = { ...req.body };
  if (body.delivered && body.opened)       body.openRate   = parseFloat(((body.opened/body.delivered)*100).toFixed(2));
  if (body.delivered && body.clicked)      body.clickRate  = parseFloat(((body.clicked/body.delivered)*100).toFixed(2));
  if (body.sent && body.bounced)           body.bounceRate = parseFloat(((body.bounced/body.sent)*100).toFixed(2));
  const doc = await EmailCampaign.findByIdAndUpdate(req.params.id, body, { new:true, runValidators:true });
  if (!doc) return next(new AppError('Email campaign not found', 404));
  success(res, { campaign: doc });
});

exports.delete = catchAsync(async (req, res, next) => {
  const doc = await EmailCampaign.findById(req.params.id);
  if (!doc) return next(new AppError('Email campaign not found', 404));
  await doc.deleteOne();
  success(res, {}, 'Email campaign deleted');
});

exports.getSummary = catchAsync(async (req, res) => {
  const agg = await EmailCampaign.aggregate([
    { $group: {
        _id: null,
        totalSent:       { $sum:'$sent' },
        totalDelivered:  { $sum:'$delivered' },
        totalOpened:     { $sum:'$opened' },
        totalClicked:    { $sum:'$clicked' },
        totalBounced:    { $sum:'$bounced' },
        totalUnsubscribed:{ $sum:'$unsubscribed' },
        totalEnquiries:  { $sum:'$enquiries' },
        totalConversions:{ $sum:'$conversions' },
        campaigns:       { $sum:1 },
    }},
  ]);
  const s = agg[0] || {};
  const safe = (n,d) => d > 0 ? parseFloat(((n/d)*100).toFixed(2)) : 0;
  success(res, {
    ...s,
    avgOpenRate:   safe(s.totalOpened,   s.totalDelivered),
    avgClickRate:  safe(s.totalClicked,  s.totalDelivered),
    avgBounceRate: safe(s.totalBounced,  s.totalSent),
  });
});
