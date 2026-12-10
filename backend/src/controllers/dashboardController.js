const KPI     = require('../services/calculations/kpiService');
const { getDBStatus } = require('../config/database');
const { success } = require('../utils/apiResponse');
const catchAsync  = require('../utils/catchAsync');
const Lead        = require('../models/Lead');

exports.getOverview = catchAsync(async (req, res) => {
  const filters  = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const kpis     = await KPI.calculate(filters);
  const recentLeads = await Lead.find({ isDuplicate:false })
    .populate('assignedTo','name').sort({ enquiryDate:-1 }).limit(5)
    .select('leadId customerName status source enquiryDate assignedTo');
  success(res, { kpis, recentLeads, dbStatus: getDBStatus(), period: filters });
});

exports.getChannelPerformance = catchAsync(async (req, res) => {
  const filters   = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const breakdown = await KPI.channelBreakdown(filters);
  success(res, { breakdown, filters });
});

exports.getLeadTrends = catchAsync(async (req, res) => {
  const days  = Number(req.query.days) || 30;
  const trend = await KPI.monthlyTrend(Math.ceil(days/30) || 1, {});
  success(res, { trends: trend });
});

exports.getMarketingSpend = catchAsync(async (req, res) => {
  const months = Number(req.query.months) || 6;
  const trend  = await KPI.monthlyTrend(months, {});
  success(res, { spend: trend.map(t => ({ month: t.month, spend: t.totalSpend, revenue: t.totalRevenue })) });
});
