const axios  = require('axios');
const logger = require('../../utils/logger');

const META_BASE = 'https://graph.facebook.com/v18.0';

const MetaService = {
  isConfigured() {
    return !!(process.env.META_ACCESS_TOKEN && process.env.META_AD_ACCOUNT_ID);
  },

  async getCampaigns() {
    if (!this.isConfigured()) return { error:'Meta API not configured', data:[] };
    try {
      const { data } = await axios.get(`${META_BASE}/${process.env.META_AD_ACCOUNT_ID}/campaigns`, {
        params: {
          access_token: process.env.META_ACCESS_TOKEN,
          fields: 'id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time',
          limit: 50,
        }
      });
      return { data: data.data || [], live:true };
    } catch(e) {
      logger.error(`Meta getCampaigns: ${e.message}`);
      return { error: e.response?.data?.error?.message || e.message, data:[] };
    }
  },

  async getCampaignInsights(campaignId, dateRange = 'last_30d') {
    if (!this.isConfigured()) return { error:'Meta API not configured' };
    try {
      const { data } = await axios.get(`${META_BASE}/${campaignId}/insights`, {
        params: {
          access_token: process.env.META_ACCESS_TOKEN,
          date_preset:  dateRange,
          fields: 'campaign_name,impressions,reach,clicks,spend,ctr,cpc,cpm,actions,cost_per_action_type,frequency',
        }
      });
      return { data: data.data || [], live:true };
    } catch(e) {
      logger.error(`Meta insights: ${e.message}`);
      return { error: e.message, data:[] };
    }
  },

  async getLeads(formId) {
    if (!this.isConfigured()) return { error:'Meta API not configured', data:[] };
    try {
      const { data } = await axios.get(`${META_BASE}/${formId}/leads`, {
        params: {
          access_token: process.env.META_ACCESS_TOKEN,
          fields: 'id,created_time,field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name',
        }
      });
      return { data: data.data || [], live:true };
    } catch(e) {
      logger.error(`Meta leads: ${e.message}`);
      return { error: e.message, data:[] };
    }
  },

  parseLeadFields(leadData) {
    const fields = {};
    (leadData.field_data || []).forEach(f => {
      fields[f.name?.toLowerCase()?.replace(/\s+/g,'_')] = f.values?.[0];
    });
    return {
      externalId:    leadData.id,
      customerName:  fields.full_name || fields.name || `${fields.first_name||''} ${fields.last_name||''}`.trim(),
      email:         fields.email,
      mobile:        fields.phone_number || fields.mobile,
      companyName:   fields.company_name || fields.company,
      source:        'meta_ads',
      marketingChannel:'meta_ads',
      campaignName:  leadData.campaign_name,
      adName:        leadData.ad_name,
      dataSource:    'api',
    };
  },
};

module.exports = MetaService;
