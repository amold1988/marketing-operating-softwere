/**
 * Generic controller factory for ad channel reports
 * Used by: Meta Ads, Google Ads, LinkedIn Ads
 */
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

const makeChannelController = (Model, channelName) => ({

  getAll: catchAsync(async (req, res) => {
    const { page=1, limit=25, startDate, endDate, campaign } = req.query;
    const filter = {};
    if (campaign) filter.campaign = campaign;
    if (startDate || endDate) {
      filter.reportDate = {};
      if (startDate) filter.reportDate.$gte = new Date(startDate);
      if (endDate)   filter.reportDate.$lte = new Date(endDate);
    }
    const skip = (Number(page)-1)*Number(limit);
    const [docs, total] = await Promise.all([
      Model.find(filter).populate('campaign','name').sort({ reportDate:-1 }).skip(skip).limit(Number(limit)),
      Model.countDocuments(filter),
    ]);
    paginated(res, docs, total, page, limit);
  }),

  getOne: catchAsync(async (req, res, next) => {
    const doc = await Model.findById(req.params.id).populate('campaign','name channel');
    if (!doc) return next(new AppError(`${channelName} report not found`, 404));
    success(res, { report: doc });
  }),

  create: catchAsync(async (req, res) => {
    const doc = await Model.create({ ...req.body, createdBy: req.user._id });
    success(res, { report: doc }, `${channelName} report created`, 201);
  }),

  update: catchAsync(async (req, res, next) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
    if (!doc) return next(new AppError(`${channelName} report not found`, 404));
    success(res, { report: doc });
  }),

  delete: catchAsync(async (req, res, next) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return next(new AppError(`${channelName} report not found`, 404));
    await doc.deleteOne();
    success(res, {}, 'Report deleted');
  }),

  getSummary: catchAsync(async (req, res) => {
    const { startDate, endDate } = req.query;
    const filter = {};
    if (startDate || endDate) {
      filter.reportDate = {};
      if (startDate) filter.reportDate.$gte = new Date(startDate);
      if (endDate)   filter.reportDate.$lte = new Date(endDate);
    }
    const agg = await Model.aggregate([
      { $match: filter },
      { $group: {
          _id: null,
          totalSpend:       { $sum: '$amountSpent' },
          totalImpressions: { $sum: '$impressions' },
          totalClicks:      { $sum: { $ifNull:['$linkClicks', { $ifNull:['$clicks', 0] }] } },
          totalLeads:       { $sum: { $ifNull:['$leads', 0] } },
          totalConversions: { $sum: { $ifNull:['$conversions', 0] } },
          records:          { $sum: 1 },
      }},
    ]);
    const s = agg[0] || { totalSpend:0, totalImpressions:0, totalClicks:0, totalLeads:0, totalConversions:0, records:0 };
    const safe = (n,d) => d > 0 ? parseFloat((n/d).toFixed(2)) : null;
    success(res, {
      ...s,
      ctr:   safe(s.totalClicks * 100, s.totalImpressions),
      cpc:   safe(s.totalSpend, s.totalClicks),
      cpl:   safe(s.totalSpend, s.totalLeads),
      cpa:   safe(s.totalSpend, s.totalConversions),
    });
  }),

  getMonthlyTrend: catchAsync(async (req, res) => {
    const trend = await Model.aggregate([
      { $group: {
          _id:         { $dateToString:{ format:'%Y-%m', date:'$reportDate' } },
          spend:       { $sum:'$amountSpent' },
          impressions: { $sum:'$impressions' },
          clicks:      { $sum:{ $ifNull:['$linkClicks',{ $ifNull:['$clicks',0] }] } },
          leads:       { $sum:{ $ifNull:['$leads',0] } },
      }},
      { $sort: { _id:1 } },
      { $limit: 12 },
    ]);
    success(res, { trend });
  }),
});

module.exports = makeChannelController;
