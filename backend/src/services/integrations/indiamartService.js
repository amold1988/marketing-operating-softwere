const axios  = require('axios');
const logger = require('../../utils/logger');
const Lead   = require('../../models/Lead');
const DupSvc = require('../duplicateDetection/duplicateService');

const IndiaMARTService = {
  isConfigured() {
    return !!(process.env.INDIAMART_API_KEY && process.env.INDIAMART_MOBILE);
  },

  async fetchLeads(startDate, endDate) {
    if (!this.isConfigured()) return { error:'IndiaMART API not configured', data:[] };
    try {
      const { data } = await axios.get('https://mapi.indiamart.com/wservce/crm/crmListing/v2/', {
        params: {
          glusr_usr_key:   process.env.INDIAMART_API_KEY,
          mobile_no:       process.env.INDIAMART_MOBILE,
          start_time:      startDate || new Date(Date.now() - 24*3600*1000).toISOString().slice(0,19).replace('T',' '),
          end_time:        endDate   || new Date().toISOString().slice(0,19).replace('T',' '),
        }
      });
      if (data.STATUS !== 200) return { error: data.MESSAGE || 'IndiaMART API error', data:[] };
      return { data: data.RESPONSE || [], live:true };
    } catch(e) {
      logger.error(`IndiaMART fetchLeads: ${e.message}`);
      return { error: e.message, data:[] };
    }
  },

  async syncToMOS(leads, userId) {
    let imported = 0, skipped = 0, duplicates = 0;
    for (const lead of leads) {
      try {
        const mapped = {
          customerName:  lead.SENDER_NAME   || 'IndiaMART Enquiry',
          companyName:   lead.SENDER_COMPANY || '',
          mobile:        lead.SENDER_MOBILE  || '',
          whatsapp:      lead.SENDER_MOBILE  || '',
          email:         lead.SENDER_EMAIL   || '',
          city:          lead.SENDER_CITY    || '',
          state:         lead.SENDER_STATE   || '',
          description:   lead.QUERY_MESSAGE  || '',
          productService:lead.SUBJECT        || '',
          source:        'indiamart',
          marketingChannel:'other',
          dataSource:    'api',
          externalId:    lead.UNIQUE_QUERY_ID || '',
          enquiryDate:   lead.QUERY_TIME ? new Date(lead.QUERY_TIME) : new Date(),
          createdBy:     userId,
        };
        const dupeCheck = await DupSvc.check(mapped);
        if (dupeCheck.isDuplicate) { duplicates++; continue; }
        await Lead.create(mapped);
        imported++;
      } catch { skipped++; }
    }
    return { imported, skipped, duplicates };
  },
};

module.exports = IndiaMARTService;
