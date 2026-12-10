const xlsx = require('xlsx');
const path = require('path');
const Lead = require('../../models/Lead');
const ImportBatch = require('../../models/ImportBatch');
const DuplicateService = require('../duplicateDetection/duplicateService');

const FIELD_MAP = {
  'customer name': 'customerName', 'name': 'customerName',
  'company': 'companyName', 'company name': 'companyName',
  'mobile': 'mobile', 'phone': 'mobile', 'contact': 'mobile',
  'whatsapp': 'whatsapp',
  'email': 'email', 'email address': 'email',
  'city': 'city', 'state': 'state', 'country': 'country',
  'product': 'productService', 'product/service': 'productService', 'service': 'productService',
  'source': 'source', 'lead source': 'source',
  'channel': 'marketingChannel',
  'status': 'status',
  'priority': 'priority',
  'budget': 'expectedBudget',
  'remarks': 'remarks', 'notes': 'remarks',
  'utm_source': 'utmSource', 'utm source': 'utmSource',
  'utm_medium': 'utmMedium', 'utm_campaign': 'utmCampaign',
};

const ImportService = {
  async processFile(file, userId) {
    const wb = xlsx.readFile(file.path);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(ws, { defval: '' });

    const batch = await ImportBatch.create({
      type: 'leads', source: file.mimetype.includes('csv') ? 'csv' : 'excel',
      fileName: file.originalname, totalRows: rows.length,
      status: 'processing', importedBy: userId,
    });

    let imported = 0, skipped = 0, duplicates = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const mapped = this._mapRow(rows[i]);
        if (!mapped.customerName && !mapped.mobile && !mapped.email) {
          skipped++; errors.push({ row: i + 2, message: 'Missing required fields (name/mobile/email)' }); continue;
        }
        const dupeCheck = await DuplicateService.check(mapped);
        await Lead.create({
          ...mapped,
          dataSource: 'csv',
          importBatch: batch._id,
          createdBy: userId,
          isDuplicate: dupeCheck.isDuplicate,
          duplicateOf: dupeCheck.isDuplicate ? dupeCheck.existingLead._id : undefined,
        });
        if (dupeCheck.isDuplicate) duplicates++;
        else imported++;
      } catch (err) {
        skipped++;
        errors.push({ row: i + 2, message: err.message });
      }
    }

    await ImportBatch.findByIdAndUpdate(batch._id, {
      imported, skipped, duplicates, errors: errors.slice(0, 50), status: 'completed',
    });

    return { batchId: batch._id, totalRows: rows.length, imported, skipped, duplicates, errors: errors.slice(0, 20) };
  },

  _mapRow(row) {
    const result = {};
    for (const [key, val] of Object.entries(row)) {
      const normalKey = key.trim().toLowerCase();
      const field = FIELD_MAP[normalKey];
      if (field && val !== '') result[field] = String(val).trim();
    }
    if (!result.enquiryDate) result.enquiryDate = new Date();
    if (!result.status) result.status = 'new';
    if (!result.priority) result.priority = 'medium';
    if (!result.source) result.source = 'csv_import';
    return result;
  },
};

module.exports = ImportService;
