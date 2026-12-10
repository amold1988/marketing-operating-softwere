/**
 * REPORT SERVICE — generates, stores and retrieves reports
 * All reports use KPIService exclusively. Never independent calculations.
 */
const KPI      = require('../calculations/kpiService');
const Campaign = require('../../models/Campaign');
const dayjs    = require('dayjs');

const ReportService = {
  // ── Build a complete report payload ──────────────────────────
  async build(type, filters = {}) {
    const resolvedFilters = KPI.resolvePeriod(
      filters.period, filters.startDate, filters.endDate
    );
    const f = { ...filters, ...resolvedFilters };

    const [kpis, channels, monthly, campaigns, sources, employees, dataQuality] = await Promise.all([
      KPI.calculate(f),
      KPI.channelBreakdown(f),
      KPI.monthlyTrend(6, f),
      KPI.campaignPerformance(f),
      KPI.sourceBreakdown(f),
      KPI.employeePerformance(f),
      KPI.dataQualityReport(),
    ]);

    return {
      type,
      title:      this._reportTitle(type, f),
      period:     f,
      generatedAt: new Date().toISOString(),
      kpis,
      channels,
      monthly,
      campaigns:  campaigns.slice(0, 20),
      sources,
      employees,
      dataQuality,
      attributionModel: filters.attributionModel || 'lead_created',
    };
  },

  _reportTitle(type, filters) {
    const labels = {
      daily: 'Daily Marketing Report', weekly: 'Weekly Marketing Report',
      monthly: 'Monthly Marketing Report', quarterly: 'Quarterly Marketing Report',
      yearly: 'Annual Marketing Report', custom: 'Custom Marketing Report',
      channel: 'Channel Performance Report', campaign: 'Campaign Performance Report',
      executive: 'Executive Summary Report',
    };
    return labels[type] || 'Marketing Report';
  },
};

module.exports = ReportService;
