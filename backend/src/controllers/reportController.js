const KPI           = require('../services/calculations/kpiService');
const ReportService = require('../services/reporting/reportService');
const PdfService    = require('../services/export/pdfService');
const ExcelService  = require('../services/export/excelService');
const { success }   = require('../utils/apiResponse');
const catchAsync    = require('../utils/catchAsync');

// ── GET /api/reports/summary ──────────────────────────────────
exports.getSummary = catchAsync(async (req, res) => {
  const filters = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const kpis    = await KPI.calculate({ ...req.query, ...filters });
  success(res, { kpis, filters });
});

// ── GET /api/reports/channel-performance ──────────────────────
exports.getChannelPerformance = catchAsync(async (req, res) => {
  const filters   = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const breakdown = await KPI.channelBreakdown({ ...req.query, ...filters });
  success(res, { breakdown, filters });
});

// ── GET /api/reports/campaign-performance ─────────────────────
exports.getCampaignPerformance = catchAsync(async (req, res) => {
  const filters   = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const campaigns = await KPI.campaignPerformance({ ...req.query, ...filters });
  success(res, { campaigns, filters });
});

// ── GET /api/reports/monthly-trend ───────────────────────────
exports.getMonthlyTrend = catchAsync(async (req, res) => {
  const months = Number(req.query.months) || 6;
  const trend  = await KPI.monthlyTrend(months, req.query);
  success(res, { trend, months });
});

// ── GET /api/reports/lead-sources ────────────────────────────
exports.getLeadSources = catchAsync(async (req, res) => {
  const filters = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const sources = await KPI.sourceBreakdown({ ...req.query, ...filters });
  success(res, { sources, filters });
});

// ── GET /api/reports/conversions ─────────────────────────────
exports.getConversions = catchAsync(async (req, res) => {
  const filters  = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const kpis     = await KPI.calculate({ ...req.query, ...filters });
  const channels = await KPI.channelBreakdown({ ...req.query, ...filters });
  success(res, { kpis, channels, filters });
});

// ── GET /api/reports/employee-performance ─────────────────────
exports.getEmployeePerformance = catchAsync(async (req, res) => {
  const filters    = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const employees  = await KPI.employeePerformance({ ...req.query, ...filters });
  success(res, { employees, filters });
});

// ── GET /api/reports/data-quality ────────────────────────────
exports.getDataQuality = catchAsync(async (req, res) => {
  const report = await KPI.dataQualityReport();
  success(res, { report });
});

// ── GET /api/reports/management-summary ──────────────────────
// Same engine as admin — identical numbers for same filters
exports.getManagementSummary = catchAsync(async (req, res) => {
  const filters  = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const f        = { ...req.query, ...filters };
  const [kpis, channels, monthly, campaigns] = await Promise.all([
    KPI.calculate(f),
    KPI.channelBreakdown(f),
    KPI.monthlyTrend(6, f),
    KPI.campaignPerformance(f),
  ]);
  success(res, { kpis, channels, monthly, campaigns: campaigns.slice(0,10), filters });
});

// ── POST /api/reports/generate ───────────────────────────────
exports.generateReport = catchAsync(async (req, res) => {
  const { type = 'custom', period, startDate, endDate, ...rest } = req.body;
  const report = await ReportService.build(type, { period, startDate, endDate, ...rest });
  success(res, { report }, 'Report generated', 201);
});

// ── GET /api/exports/pdf ──────────────────────────────────────
exports.exportPDF = catchAsync(async (req, res) => {
  const filters = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const report  = await ReportService.build(req.query.type || 'custom', { ...req.query, ...filters });
  const buffer  = await PdfService.generate(report);
  const name    = `MOS_Report_${new Date().toISOString().slice(0,10)}.pdf`;
  res.set({ 'Content-Type':'application/pdf', 'Content-Disposition':`attachment; filename="${name}"` });
  res.send(buffer);
});

// ── GET /api/exports/excel ────────────────────────────────────
exports.exportExcel = catchAsync(async (req, res) => {
  const filters = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const report  = await ReportService.build(req.query.type || 'custom', { ...req.query, ...filters });
  const buffer  = ExcelService.generate(report);
  const name    = `MOS_Report_${new Date().toISOString().slice(0,10)}.xlsx`;
  res.set({ 'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition':`attachment; filename="${name}"` });
  res.send(buffer);
});

// ── GET /api/exports/csv ──────────────────────────────────────
exports.exportCSV = catchAsync(async (req, res) => {
  const filters  = KPI.resolvePeriod(req.query.period, req.query.startDate, req.query.endDate);
  const channels = await KPI.channelBreakdown({ ...req.query, ...filters });
  const headers  = ['Channel','Total Leads','Qualified','Converted','Spend','CPL','ROAS'];
  const rows     = channels.map(c => [c.channel,c.totalLeads,c.qualifiedLeads,c.convertedLeads,c.totalSpend,c.cpl,c.roas].join(','));
  const csv      = [headers.join(','), ...rows].join('\n');
  const name     = `MOS_Channel_Report_${new Date().toISOString().slice(0,10)}.csv`;
  res.set({ 'Content-Type':'text/csv', 'Content-Disposition':`attachment; filename="${name}"` });
  res.send(csv);
});
