const Campaign  = require('../models/Campaign');
const Lead      = require('../models/Lead');
const MarketingExpense = require('../models/MarketingExpense');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');
const KPI        = require('../services/calculations/kpiService');

exports.getCampaigns = catchAsync(async (req, res) => {
  const { page=1, limit=25, channel, status, search } = req.query;
  const filter = {};
  if (channel) filter.channel = channel;
  if (status)  filter.status  = status;
  if (search)  filter.$text   = { $search: search };
  const skip = (Number(page)-1)*Number(limit);
  const [campaigns, total] = await Promise.all([
    Campaign.find(filter).populate('owner','name').sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
    Campaign.countDocuments(filter),
  ]);
  paginated(res, campaigns, total, page, limit);
});

exports.getCampaign = catchAsync(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id).populate('owner','name email');
  if (!campaign) return next(new AppError('Campaign not found', 404));
  // Live stats from leads
  const [leads, qualified, converted, spendAgg] = await Promise.all([
    Lead.countDocuments({ campaignId: campaign._id, isDuplicate:false }),
    Lead.countDocuments({ campaignId: campaign._id, isDuplicate:false, status:'qualified' }),
    Lead.countDocuments({ campaignId: campaign._id, isDuplicate:false, isConverted:true }),
    MarketingExpense.aggregate([{ $match:{ campaign: campaign._id } }, { $group:{ _id:null, total:{ $sum:'$amount' } } }]),
  ]);
  const actualSpend = spendAgg[0]?.total || 0;
  const cpl  = KPI.safeDivide(actualSpend, leads);
  success(res, { campaign, stats:{ leads, qualified, converted, actualSpend, cpl } });
});

exports.createCampaign = catchAsync(async (req, res) => {
  const campaign = await Campaign.create({ ...req.body, createdBy: req.user._id });
  success(res, { campaign }, 'Campaign created', 201);
});

exports.updateCampaign = catchAsync(async (req, res, next) => {
  const campaign = await Campaign.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
  if (!campaign) return next(new AppError('Campaign not found', 404));
  success(res, { campaign });
});

exports.deleteCampaign = catchAsync(async (req, res, next) => {
  const c = await Campaign.findById(req.params.id);
  if (!c) return next(new AppError('Campaign not found', 404));
  await c.deleteOne();
  success(res, {}, 'Campaign deleted');
});

exports.getCampaignStats = catchAsync(async (req, res) => {
  const { period='last_30_days' } = req.query;
  const filters  = KPI.resolvePeriod(period, req.query.startDate, req.query.endDate);
  const campaigns = await KPI.campaignPerformance(filters);
  success(res, { campaigns, filters });
});
