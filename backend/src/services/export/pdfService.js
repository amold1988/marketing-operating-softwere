const PDFDocument = require('pdfkit');

const COLORS = {
  navy: '#142B45', teal: '#16A6A1', gold: '#E9B44C',
  green: '#27ae60', red: '#e74c3c', gray: '#5a7a94',
  lightGray: '#f3f5f7', white: '#ffffff', text: '#283441',
};

const PdfService = {
  async generate(report) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
      const buffers = [];
      doc.on('data',  chunk => buffers.push(chunk));
      doc.on('end',   () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const W = doc.page.width - 80; // usable width
      const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
      const fmtNum = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';
      const fmtVal = (v) => (v === 'N/A' || v === null || v === undefined) ? 'N/A' : (typeof v === 'number' ? v.toLocaleString() : String(v));

      // ── HEADER PAGE ───────────────────────────────────────────
      // Navy banner
      doc.rect(0, 0, doc.page.width, 100).fill(COLORS.navy);
      doc.fillColor(COLORS.white)
         .fontSize(22).font('Helvetica-Bold').text('MOS', 40, 28)
         .fontSize(10).font('Helvetica').text('Marketing Operating System', 40, 54)
         .fontSize(18).font('Helvetica-Bold').text(report.title, 160, 32)
         .fontSize(10).font('Helvetica').fillColor('rgba(255,255,255,0.7)')
         .text(`Period: ${this._formatPeriod(report.period)}`, 160, 56)
         .text(`Generated: ${new Date(report.generatedAt).toLocaleString('en-IN')}`, 160, 70);

      // Teal accent line
      doc.rect(0, 100, doc.page.width, 4).fill(COLORS.teal);

      let y = 120;

      // ── EXECUTIVE SUMMARY ─────────────────────────────────────
      doc.fillColor(COLORS.navy).fontSize(13).font('Helvetica-Bold')
         .text('Executive Summary', 40, y);
      y += 20;

      const K = report.kpis;
      const kpiCards = [
        ['Total Enquiries',    fmtNum(K.totalEnquiries),   COLORS.navy],
        ['Total Leads',        fmtNum(K.totalLeads),        COLORS.teal],
        ['Qualified Leads',    fmtNum(K.qualifiedLeads),    '#6C5CE7'],
        ['Converted Leads',    fmtNum(K.convertedLeads),    COLORS.green],
        ['Marketing Spend',    fmtINR(K.totalSpend),        '#e17055'],
        ['ROAS',               K.roas !== 'N/A' ? `${K.roas}x` : 'N/A', COLORS.gold],
      ];

      const cardW = (W - 20) / 3;
      kpiCards.forEach(([label, value, color], i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx  = 40 + col * (cardW + 10);
        const cy  = y + row * 70;
        doc.roundedRect(cx, cy, cardW, 58, 4).fill(color);
        doc.fillColor(COLORS.white).fontSize(9).font('Helvetica').text(label, cx + 10, cy + 10, { width: cardW - 20 });
        doc.fontSize(18).font('Helvetica-Bold').text(value, cx + 10, cy + 24, { width: cardW - 20 });
      });
      y += 160;

      // ── KPI TABLE ─────────────────────────────────────────────
      doc.fillColor(COLORS.navy).fontSize(13).font('Helvetica-Bold').text('Key Performance Indicators', 40, y);
      y += 18;

      const kpiRows = [
        ['Cost Per Lead (CPL)',           K.cpl !== 'N/A' ? fmtINR(K.cpl) : 'N/A'],
        ['Cost Per Qualified Lead (CPQL)',K.cpql !== 'N/A' ? fmtINR(K.cpql) : 'N/A'],
        ['Cost Per Acquisition (CPA)',    K.cpa !== 'N/A' ? fmtINR(K.cpa) : 'N/A'],
        ['Conversion Rate',               K.conversionRate !== 'N/A' ? `${K.conversionRate}%` : 'N/A'],
        ['Qualified Rate',                K.qualifiedRate !== 'N/A' ? `${K.qualifiedRate}%` : 'N/A'],
        ['ROAS',                          K.roas !== 'N/A' ? `${K.roas}x` : 'N/A'],
        ['Total Revenue (Attributed)',    K.totalRevenue > 0 ? fmtINR(K.totalRevenue) : 'N/A'],
      ];

      kpiRows.forEach(([label, val], i) => {
        const rowY = y + i * 22;
        if (i % 2 === 0) doc.rect(40, rowY, W, 22).fill(COLORS.lightGray);
        doc.fillColor(COLORS.text).fontSize(10).font('Helvetica').text(label, 50, rowY + 6);
        doc.fontSize(10).font('Helvetica-Bold').text(val, 40, rowY + 6, { align: 'right', width: W - 10 });
      });
      y += kpiRows.length * 22 + 20;

      // ── CHANNEL PERFORMANCE TABLE ─────────────────────────────
      if (y > doc.page.height - 180) { doc.addPage(); y = 40; }
      doc.fillColor(COLORS.navy).fontSize(13).font('Helvetica-Bold').text('Channel Performance', 40, y);
      y += 18;

      const chHeaders = ['Channel','Leads','Qualified','Converted','Spend','CPL','ROAS'];
      const chWidths  = [100, 55, 65, 65, 80, 65, 60];
      // Header row
      doc.rect(40, y, W, 22).fill(COLORS.navy);
      let cx2 = 40;
      chHeaders.forEach((h, i) => {
        doc.fillColor(COLORS.white).fontSize(9).font('Helvetica-Bold').text(h, cx2 + 4, y + 7, { width: chWidths[i] - 4 });
        cx2 += chWidths[i];
      });
      y += 22;

      (report.channels || []).slice(0, 10).forEach((ch, ri) => {
        if (y > doc.page.height - 60) { doc.addPage(); y = 40; }
        if (ri % 2 === 0) doc.rect(40, y, W, 20).fill(COLORS.lightGray);
        const row = [
          ch.channel?.replace('_',' ').replace(/\b\w/g, l => l.toUpperCase()),
          fmtNum(ch.totalLeads), fmtNum(ch.qualifiedLeads),
          fmtNum(ch.convertedLeads),
          ch.totalSpend > 0 ? fmtINR(ch.totalSpend) : '—',
          ch.cpl !== 'N/A' ? fmtINR(ch.cpl) : 'N/A',
          ch.roas !== 'N/A' ? `${ch.roas}x` : 'N/A',
        ];
        let cxr = 40;
        row.forEach((v, i) => {
          doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(v, cxr + 4, y + 5, { width: chWidths[i] - 4 });
          cxr += chWidths[i];
        });
        y += 20;
      });
      y += 20;

      // ── TOP CAMPAIGNS ─────────────────────────────────────────
      if ((report.campaigns || []).length) {
        if (y > doc.page.height - 120) { doc.addPage(); y = 40; }
        doc.fillColor(COLORS.navy).fontSize(13).font('Helvetica-Bold').text('Top Campaign Performance', 40, y);
        y += 18;

        const campH = ['Campaign','Channel','Leads','Converted','Spend','ROAS'];
        const campW = [140, 90, 55, 65, 80, 60];
        doc.rect(40, y, W, 22).fill(COLORS.teal);
        let cch = 40;
        campH.forEach((h, i) => {
          doc.fillColor(COLORS.white).fontSize(9).font('Helvetica-Bold').text(h, cch + 4, y + 7, { width: campW[i] - 4 });
          cch += campW[i];
        });
        y += 22;

        (report.campaigns || []).slice(0, 8).forEach((c, ri) => {
          if (y > doc.page.height - 40) { doc.addPage(); y = 40; }
          if (ri % 2 === 0) doc.rect(40, y, W, 20).fill(COLORS.lightGray);
          const row2 = [c.name, c.channel?.replace('_',' '), fmtNum(c.totalLeads), fmtNum(c.converted), c.spend > 0 ? fmtINR(c.spend) : '—', c.roas !== 'N/A' ? `${c.roas}x` : 'N/A'];
          let ccr = 40;
          row2.forEach((v, i) => {
            doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(String(v||'—'), ccr + 4, y + 5, { width: campW[i] - 4 });
            ccr += campW[i];
          });
          y += 20;
        });
        y += 20;
      }

      // ── DATA QUALITY ──────────────────────────────────────────
      if (y > doc.page.height - 120) { doc.addPage(); y = 40; }
      doc.fillColor(COLORS.navy).fontSize(13).font('Helvetica-Bold').text('Data Quality Status', 40, y);
      y += 18;
      const dq = report.dataQuality;
      doc.fillColor(COLORS.text).fontSize(10).font('Helvetica')
         .text(`Overall Data Accuracy: `, 40, y)
         .fillColor(dq?.accuracy >= 95 ? COLORS.green : COLORS.gold)
         .font('Helvetica-Bold').text(`${dq?.accuracy || 0}%`, 180, y);
      y += 16;
      (dq?.issues || []).forEach(issue => {
        doc.fillColor(COLORS.text).fontSize(9).font('Helvetica')
           .text(`• ${issue.label}: ${issue.count} (${issue.pct}%)`, 50, y);
        y += 14;
      });

      // ── FOOTER on all pages ───────────────────────────────────
      const totalPages = doc.bufferedPageRange().count;
      for (let i = 0; i < totalPages; i++) {
        doc.switchToPage(i);
        doc.rect(0, doc.page.height - 36, doc.page.width, 36).fill(COLORS.navy);
        doc.fillColor('rgba(255,255,255,0.6)').fontSize(8).font('Helvetica')
           .text('CONFIDENTIAL — MOS Marketing Operating System', 40, doc.page.height - 22)
           .text(`Page ${i+1} of ${totalPages}`, 0, doc.page.height - 22, { align: 'right', width: doc.page.width - 40 });
      }

      doc.end();
    });
  },

  _formatPeriod(period) {
    if (!period) return 'All Time';
    if (period.startDate && period.endDate) {
      const s = new Date(period.startDate).toLocaleDateString('en-IN');
      const e = new Date(period.endDate).toLocaleDateString('en-IN');
      return `${s} – ${e}`;
    }
    return (period.period || 'last_30_days').replace(/_/g,' ').replace(/\b\w/g,l=>l.toUpperCase());
  },
};

module.exports = PdfService;
