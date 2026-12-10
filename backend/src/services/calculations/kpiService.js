/**
 * SHARED KPI SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Single source of truth for ALL marketing KPI calculations.
 * Used by: Admin Dashboard, Management Dashboard, Report Engine.
 * Admin + Boss with same filters MUST return identical numbers.
 * ─────────────────────────────────────────────────────────────────
 */
const Lead            = require('../../models/Lead');
const MarketingExpense= require('../../models/MarketingExpense');
const Campaign        = require('../../models/Campaign');
const dayjs           = require('dayjs');

// Safe division — returns null (displayed as N/A) when denominator is 0
const safeDivide = (num, den, decimals = 2) =>
  den && den > 0 ? parseFloat((num / den).toFixed(decimals)) : null;

// ── Date range builder ──────────────────────────────────────────
const buildDateRanges = (filters = {}) => {
  const { startDate, endDate, period } = filters;
  if (startDate && endDate) {
    return {
      leadRange:    { enquiryDate: { $gte: new Date(startDate), $lte: new Date(new Date(endDate).setHours(23,59,59)) } },
      expenseRange: { date:        { $gte: new Date(startDate), $lte: new Date(new Date(endDate).setHours(23,59,59)) } },
    };
  }
  return { leadRange: {}, expenseRange: {} };
};

// ── Lead filter builder ─────────────────────────────────────────
const buildLeadFilter = (filters = {}, dateRange = {}) => {
  const f = { isDuplicate: false, ...dateRange };
  if (filters.channel)    f.marketingChannel = filters.channel;
  if (filters.campaignId) f.campaignId = filters.campaignId;
  if (filters.source)     f.source = filters.source;
  if (filters.assignedTo) f.assignedTo = filters.assignedTo;
  if (filters.status)     f.status = filters.status;
  return f;
};

// ── Expense filter builder ──────────────────────────────────────
const buildExpenseFilter = (filters = {}, dateRange = {}) => {
  const f = { ...dateRange };
  if (filters.channel)    f.channel = filters.channel;
  if (filters.campaignId) f.campaign = filters.campaignId;
  return f;
};

// ═══════════════════════════════════════════════════════════════
//  CORE: calculate all KPIs for given filters
// ═══════════════════════════════════════════════════════════════
const calculate = async (filters = {}) => {
  const { leadRange, expenseRange } = buildDateRanges(filters);
  const leadFilter    = buildLeadFilter(filters, leadRange);
  const expenseFilter = buildExpenseFilter(filters, expenseRange);

  const [
    totalEnquiries,
    totalLeads,
    qualifiedLeads,
    convertedLeads,
    lostLeads,
    followUpPending,
    assignedLeads,
    expenseAgg,
    revenueAgg,
    newLeads,
  ] = await Promise.all([
    Lead.countDocuments({ isDuplicate: false, ...leadRange }),
    Lead.countDocuments(leadFilter),
    Lead.countDocuments({ ...leadFilter, status: 'qualified' }),
    Lead.countDocuments({ ...leadFilter, isConverted: true }),
    Lead.countDocuments({ ...leadFilter, status: 'lost' }),
    Lead.countDocuments({ ...leadFilter, status: 'follow_up_pending' }),
    Lead.countDocuments({ ...leadFilter, status: { $in: ['assigned','contacted','follow_up_pending','qualified'] } }),
    MarketingExpense.aggregate([
      { $match: expenseFilter },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Lead.aggregate([
      { $match: { ...leadFilter, isConverted: true, conversionValue: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$conversionValue' } } },
    ]),
    Lead.countDocuments({ ...leadFilter, status: 'new' }),
  ]);

  const totalSpend   = expenseAgg[0]?.total   || 0;
  const totalRevenue = revenueAgg[0]?.total   || 0;

  // ── KPI calculations ──────────────────────────────────────────
  const cpl            = safeDivide(totalSpend, totalLeads);
  const cpql           = safeDivide(totalSpend, qualifiedLeads);
  const cpa            = safeDivide(totalSpend, convertedLeads);
  const conversionRate = safeDivide(convertedLeads * 100, totalLeads);
  const roas           = totalRevenue > 0 ? safeDivide(totalRevenue, totalSpend) : null;
  const qualifiedRate  = safeDivide(qualifiedLeads * 100, totalLeads);
  const lostRate       = safeDivide(lostLeads * 100, totalLeads);

  return {
    // Counts
    totalEnquiries, totalLeads, qualifiedLeads, convertedLeads,
    lostLeads, followUpPending, assignedLeads, newLeads,
    // Financials
    totalSpend, totalRevenue,
    remainingBudget: null, // set by budget module
    // KPIs (null = N/A — not enough data)
    cpl:            cpl            ?? 'N/A',
    cpql:           cpql           ?? 'N/A',
    cpa:            cpa            ?? 'N/A',
    conversionRate: conversionRate ?? 'N/A',
    qualifiedRate:  qualifiedRate  ?? 'N/A',
    lostRate:       lostRate       ?? 'N/A',
    roas:           roas           ?? 'N/A',
    // Meta
    calculatedAt:   new Date().toISOString(),
    filtersApplied: filters,
  };
};

// ═══════════════════════════════════════════════════════════════
//  CHANNEL BREAKDOWN — one row per channel
// ═══════════════════════════════════════════════════════════════
const CHANNELS = ['meta_ads','google_ads','linkedin_ads','email_marketing','social_media','seo','google_business','direct','other'];

const channelBreakdown = async (filters = {}) => {
  const results = await Promise.all(
    CHANNELS.map(ch => calculate({ ...filters, channel: ch }))
  );
  return CHANNELS.map((ch, i) => ({ channel: ch, ...results[i] }))
    .filter(r => r.totalLeads > 0 || r.totalSpend > 0); // hide empty channels
};

// ═══════════════════════════════════════════════════════════════
//  MONTHLY TREND — last N months
// ═══════════════════════════════════════════════════════════════
const monthlyTrend = async (months = 6, baseFilters = {}) => {
  const results = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = dayjs().subtract(i, 'month').startOf('month').toDate();
    const end   = dayjs().subtract(i, 'month').endOf('month').toDate();
    const label = dayjs().subtract(i, 'month').format('MMM YYYY');
    const kpis  = await calculate({ ...baseFilters, startDate: start.toISOString(), endDate: end.toISOString() });
    results.push({ month: label, ...kpis });
  }
  return results;
};

// ═══════════════════════════════════════════════════════════════
//  CAMPAIGN PERFORMANCE
// ═══════════════════════════════════════════════════════════════
const campaignPerformance = async (filters = {}) => {
  const { leadRange, expenseRange } = buildDateRanges(filters);

  const [leadsByCampaign, expensesByCampaign, campaigns] = await Promise.all([
    Lead.aggregate([
      { $match: { isDuplicate: false, campaignId: { $exists: true }, ...leadRange } },
      { $group: {
          _id:        '$campaignId',
          totalLeads: { $sum: 1 },
          qualified:  { $sum: { $cond: [{ $eq: ['$status','qualified'] }, 1, 0] } },
          converted:  { $sum: { $cond: ['$isConverted', 1, 0] } },
          revenue:    { $sum: { $ifNull: ['$conversionValue', 0] } },
      }},
    ]),
    MarketingExpense.aggregate([
      { $match: { campaign: { $exists: true }, ...expenseRange } },
      { $group: { _id: '$campaign', spend: { $sum: '$amount' } } },
    ]),
    Campaign.find({}).select('name channel status approvedBudget'),
  ]);

  const campaignMap  = Object.fromEntries(campaigns.map(c => [c._id.toString(), c]));
  const expenseMap   = Object.fromEntries(expensesByCampaign.map(e => [e._id?.toString(), e.spend]));

  return leadsByCampaign.map(r => {
    const id      = r._id?.toString();
    const camp    = campaignMap[id] || {};
    const spend   = expenseMap[id] || 0;
    return {
      campaignId:  id,
      name:        camp.name    || 'Unknown Campaign',
      channel:     camp.channel || '—',
      status:      camp.status  || '—',
      budget:      camp.approvedBudget || 0,
      spend,
      totalLeads:  r.totalLeads,
      qualified:   r.qualified,
      converted:   r.converted,
      revenue:     r.revenue,
      cpl:         safeDivide(spend, r.totalLeads)   ?? 'N/A',
      cpa:         safeDivide(spend, r.converted)    ?? 'N/A',
      roas:        r.revenue > 0 ? safeDivide(r.revenue, spend) ?? 'N/A' : 'N/A',
      convRate:    safeDivide(r.converted * 100, r.totalLeads) ?? 'N/A',
    };
  }).sort((a, b) => b.totalLeads - a.totalLeads);
};

// ═══════════════════════════════════════════════════════════════
//  SOURCE BREAKDOWN
// ═══════════════════════════════════════════════════════════════
const sourceBreakdown = async (filters = {}) => {
  const { leadRange } = buildDateRanges(filters);
  return Lead.aggregate([
    { $match: { isDuplicate: false, ...leadRange } },
    { $group: {
        _id:       '$source',
        total:     { $sum: 1 },
        qualified: { $sum: { $cond: [{ $eq: ['$status','qualified'] }, 1, 0] } },
        converted: { $sum: { $cond: ['$isConverted', 1, 0] } },
    }},
    { $sort: { total: -1 } },
  ]);
};

// ═══════════════════════════════════════════════════════════════
//  EMPLOYEE PERFORMANCE
// ═══════════════════════════════════════════════════════════════
const employeePerformance = async (filters = {}) => {
  const { leadRange } = buildDateRanges(filters);
  return Lead.aggregate([
    { $match: { isDuplicate: false, assignedTo: { $exists: true }, ...leadRange } },
    { $group: {
        _id:       '$assignedTo',
        assigned:  { $sum: 1 },
        contacted: { $sum: { $cond: [{ $in: ['$status',['contacted','follow_up_pending','qualified']] }, 1, 0] } },
        converted: { $sum: { $cond: ['$isConverted', 1, 0] } },
        lost:      { $sum: { $cond: [{ $eq: ['$status','lost'] }, 1, 0] } },
        revenue:   { $sum: { $ifNull: ['$conversionValue', 0] } },
    }},
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmpty: true } },
    { $project: {
        name:      '$user.name',
        email:     '$user.email',
        assigned:  1, contacted: 1, converted: 1, lost: 1, revenue: 1,
        convRate:  { $cond: [{ $gt: ['$assigned', 0] }, { $multiply: [{ $divide: ['$converted','$assigned'] }, 100] }, 0] },
    }},
    { $sort: { converted: -1 } },
  ]);
};

// ═══════════════════════════════════════════════════════════════
//  DATA QUALITY REPORT
// ═══════════════════════════════════════════════════════════════
const dataQualityReport = async () => {
  const total = await Lead.countDocuments({ isDuplicate: false });
  if (!total) return { total: 0, accuracy: 100, issues: [] };

  const [duplicates, missingSource, missingEmail, missingMobile, missingChannel] = await Promise.all([
    Lead.countDocuments({ isDuplicate: true }),
    Lead.countDocuments({ isDuplicate: false, $or: [{ source: { $exists: false } }, { source: 'manual' }] }),
    Lead.countDocuments({ isDuplicate: false, email: { $in: [null, '', undefined] } }),
    Lead.countDocuments({ isDuplicate: false, mobile: { $in: [null, '', undefined] } }),
    Lead.countDocuments({ isDuplicate: false, marketingChannel: { $in: [null, '', undefined] } }),
  ]);

  const pct = (n) => parseFloat(((n / (total || 1)) * 100).toFixed(1));
  const issueCount = duplicates + missingEmail + missingMobile;
  const accuracy   = Math.max(0, parseFloat((100 - (issueCount / (total || 1)) * 100).toFixed(1)));

  return {
    total, accuracy,
    issues: [
      { label: 'Duplicate Leads',       count: duplicates,      pct: pct(duplicates),      severity: 'medium' },
      { label: 'Missing Source',         count: missingSource,   pct: pct(missingSource),   severity: 'low' },
      { label: 'Missing Email',          count: missingEmail,    pct: pct(missingEmail),    severity: 'medium' },
      { label: 'Missing Mobile',         count: missingMobile,   pct: pct(missingMobile),   severity: 'medium' },
      { label: 'Missing Channel',        count: missingChannel,  pct: pct(missingChannel),  severity: 'low' },
    ],
  };
};

// ═══════════════════════════════════════════════════════════════
//  PERIOD HELPER — convert period string → date range
// ═══════════════════════════════════════════════════════════════
const resolvePeriod = (period, startDate, endDate) => {
  if (startDate && endDate) return { startDate, endDate, period: 'custom' };
  const now = dayjs();
  const presets = {
    today:           { s: now.startOf('day'),               e: now.endOf('day') },
    yesterday:       { s: now.subtract(1,'day').startOf('day'), e: now.subtract(1,'day').endOf('day') },
    last_7_days:     { s: now.subtract(7,'day'),             e: now },
    last_30_days:    { s: now.subtract(30,'day'),            e: now },
    current_month:   { s: now.startOf('month'),              e: now.endOf('month') },
    previous_month:  { s: now.subtract(1,'month').startOf('month'), e: now.subtract(1,'month').endOf('month') },
    current_quarter: { s: now.startOf('quarter'),            e: now.endOf('quarter') },
    previous_quarter:{ s: now.subtract(1,'quarter').startOf('quarter'), e: now.subtract(1,'quarter').endOf('quarter') },
    current_year:    { s: now.startOf('year'),               e: now.endOf('year') },
    previous_year:   { s: now.subtract(1,'year').startOf('year'), e: now.subtract(1,'year').endOf('year') },
  };
  const range = presets[period] || presets.last_30_days;
  return { startDate: range.s.toDate().toISOString(), endDate: range.e.toDate().toISOString(), period };
};

module.exports = {
  calculate, channelBreakdown, monthlyTrend,
  campaignPerformance, sourceBreakdown, employeePerformance,
  dataQualityReport, resolvePeriod, safeDivide,
};
