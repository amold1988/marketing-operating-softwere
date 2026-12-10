const xlsx = require('xlsx');

const fmtINR = (n) => typeof n === 'number' ? n : (n === 'N/A' ? 'N/A' : 0);
const fmtPct = (n) => typeof n === 'number' ? `${n}%` : 'N/A';

const ExcelService = {
  generate(report) {
    const wb = xlsx.utils.book_new();

    // ── Sheet 1: Summary ──────────────────────────────────────
    const K = report.kpis;
    const summaryData = [
      ['MOS — Marketing Report', '', '', ''],
      [report.title, '', '', ''],
      ['Period', this._formatPeriod(report.period), '', ''],
      ['Generated At', new Date(report.generatedAt).toLocaleString('en-IN'), '', ''],
      ['', '', '', ''],
      ['KPI', 'Value', 'Note', ''],
      ['Total Enquiries',      K.totalEnquiries,  '',                  ''],
      ['Total Leads (Unique)', K.totalLeads,       'Duplicates excluded',''],
      ['Qualified Leads',      K.qualifiedLeads,  '',                  ''],
      ['Converted Leads',      K.convertedLeads,  '',                  ''],
      ['Lost Leads',           K.lostLeads,        '',                  ''],
      ['Follow-up Pending',    K.followUpPending,  '',                  ''],
      ['Total Marketing Spend',fmtINR(K.totalSpend),    'INR',          ''],
      ['Total Revenue (Attr)', K.totalRevenue > 0 ? fmtINR(K.totalRevenue) : 'N/A', 'Only attributed revenue', ''],
      ['Cost Per Lead (CPL)',  fmtINR(K.cpl),     'INR',               ''],
      ['Cost Per Qualified Lead',fmtINR(K.cpql),  'INR',               ''],
      ['Cost Per Acquisition', fmtINR(K.cpa),     'INR',               ''],
      ['Conversion Rate',      fmtPct(K.conversionRate), '%',           ''],
      ['Qualified Rate',       fmtPct(K.qualifiedRate),  '%',           ''],
      ['ROAS',                 K.roas !== 'N/A' ? `${K.roas}x` : 'N/A', 'Revenue ÷ Spend', ''],
      ['Attribution Model',    report.attributionModel || 'lead_created','', ''],
      ['Calculated At',        K.calculatedAt,     '',                  ''],
    ];
    const wsSummary = xlsx.utils.aoa_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch:30 }, { wch:20 }, { wch:30 }, { wch:10 }];
    xlsx.utils.book_append_sheet(wb, wsSummary, 'Summary');

    // ── Sheet 2: Channel Performance ──────────────────────────
    const chHeaders = ['Channel','Total Leads','Qualified','Converted','Lost','Spend (₹)','Revenue (₹)','CPL (₹)','CPQL (₹)','CPA (₹)','Conversion Rate %','ROAS'];
    const chRows = (report.channels || []).map(c => [
      c.channel?.replace(/_/g,' '), c.totalLeads, c.qualifiedLeads, c.convertedLeads,
      c.lostLeads, c.totalSpend, c.totalRevenue,
      c.cpl !== 'N/A' ? c.cpl : 'N/A', c.cpql !== 'N/A' ? c.cpql : 'N/A',
      c.cpa !== 'N/A' ? c.cpa : 'N/A',
      c.conversionRate !== 'N/A' ? c.conversionRate : 'N/A',
      c.roas !== 'N/A' ? c.roas : 'N/A',
    ]);
    const wsChannel = xlsx.utils.aoa_to_sheet([chHeaders, ...chRows]);
    wsChannel['!cols'] = chHeaders.map(() => ({ wch: 18 }));
    xlsx.utils.book_append_sheet(wb, wsChannel, 'Channel Performance');

    // ── Sheet 3: Campaign Performance ─────────────────────────
    const campH = ['Campaign','Channel','Status','Budget (₹)','Spend (₹)','Leads','Qualified','Converted','Revenue (₹)','CPL','CPA','ROAS','Conv Rate %'];
    const campRows = (report.campaigns || []).map(c => [
      c.name, c.channel, c.status, c.budget, c.spend,
      c.totalLeads, c.qualified, c.converted, c.revenue,
      c.cpl !== 'N/A' ? c.cpl : 'N/A',
      c.cpa !== 'N/A' ? c.cpa : 'N/A',
      c.roas !== 'N/A' ? c.roas : 'N/A',
      c.convRate !== 'N/A' ? c.convRate : 'N/A',
    ]);
    const wsCamp = xlsx.utils.aoa_to_sheet([campH, ...campRows]);
    wsCamp['!cols'] = campH.map(() => ({ wch: 16 }));
    xlsx.utils.book_append_sheet(wb, wsCamp, 'Campaign Performance');

    // ── Sheet 4: Monthly Trend ────────────────────────────────
    const mHeaders = ['Month','Enquiries','Leads','Qualified','Converted','Spend (₹)','Revenue (₹)','CPL','ROAS'];
    const mRows = (report.monthly || []).map(m => [
      m.month, m.totalEnquiries, m.totalLeads, m.qualifiedLeads, m.convertedLeads,
      m.totalSpend, m.totalRevenue,
      m.cpl !== 'N/A' ? m.cpl : 'N/A',
      m.roas !== 'N/A' ? m.roas : 'N/A',
    ]);
    const wsMonthly = xlsx.utils.aoa_to_sheet([mHeaders, ...mRows]);
    wsMonthly['!cols'] = mHeaders.map(() => ({ wch: 15 }));
    xlsx.utils.book_append_sheet(wb, wsMonthly, 'Monthly Trend');

    // ── Sheet 5: Lead Sources ─────────────────────────────────
    const srcH = ['Source','Total Leads','Qualified','Converted','Conv Rate %'];
    const srcRows = (report.sources || []).map(s => [
      s._id, s.total, s.qualified, s.converted,
      s.total > 0 ? parseFloat(((s.converted/s.total)*100).toFixed(1)) : 0,
    ]);
    const wsSrc = xlsx.utils.aoa_to_sheet([srcH, ...srcRows]);
    wsSrc['!cols'] = srcH.map(() => ({ wch: 20 }));
    xlsx.utils.book_append_sheet(wb, wsSrc, 'Lead Sources');

    // ── Sheet 6: Employee Performance ─────────────────────────
    const empH = ['Employee','Email','Assigned','Contacted','Converted','Lost','Revenue (₹)','Conv Rate %'];
    const empRows = (report.employees || []).map(e => [
      e.name||'Unknown', e.email||'', e.assigned, e.contacted, e.converted, e.lost, e.revenue,
      parseFloat((e.convRate||0).toFixed(1)),
    ]);
    const wsEmp = xlsx.utils.aoa_to_sheet([empH, ...empRows]);
    wsEmp['!cols'] = empH.map(() => ({ wch: 18 }));
    xlsx.utils.book_append_sheet(wb, wsEmp, 'Employee Performance');

    // ── Sheet 7: Data Quality ─────────────────────────────────
    const dqH = ['Issue','Count','Percentage %','Severity'];
    const dqRows = (report.dataQuality?.issues || []).map(i => [i.label, i.count, i.pct, i.severity]);
    const wsDQ = xlsx.utils.aoa_to_sheet([
      ['Data Quality Report','','',''],
      ['Overall Accuracy', `${report.dataQuality?.accuracy||0}%`, '', ''],
      ['Total Leads', report.dataQuality?.total || 0, '', ''],
      ['', '', '', ''],
      dqH, ...dqRows,
    ]);
    wsDQ['!cols'] = [{ wch:30 }, { wch:12 }, { wch:16 }, { wch:12 }];
    xlsx.utils.book_append_sheet(wb, wsDQ, 'Data Quality');

    return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
  },

  _formatPeriod(period) {
    if (!period) return 'All Time';
    if (period.startDate && period.endDate) {
      return `${new Date(period.startDate).toLocaleDateString('en-IN')} – ${new Date(period.endDate).toLocaleDateString('en-IN')}`;
    }
    return (period.period || '').replace(/_/g,' ');
  },
};

module.exports = ExcelService;
