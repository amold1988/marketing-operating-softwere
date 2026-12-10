const axios  = require('axios');
const logger = require('../../utils/logger');

const GoogleService = {
  isConfigured() {
    return !!(process.env.GOOGLE_ADS_DEVELOPER_TOKEN && process.env.GOOGLE_ADS_CUSTOMER_ID);
  },

  isGSCConfigured() {
    return !!(process.env.GSC_SITE_URL && process.env.GOOGLE_ADS_CLIENT_ID);
  },

  async getCampaigns() {
    if (!this.isConfigured()) return { error:'Google Ads API not configured', data:[] };
    logger.info('Google Ads API: getCampaigns called');
    // Google Ads API requires OAuth2 — returning structure for integration
    return {
      error: null,
      data:  [],
      message: 'Google Ads API requires OAuth2 setup. Configure GOOGLE_ADS_REFRESH_TOKEN in .env',
      docsUrl: 'https://developers.google.com/google-ads/api/docs/get-started/oauth-cloud',
      live: false,
    };
  },

  async getSearchConsoleData(siteUrl, startDate, endDate) {
    if (!this.isGSCConfigured()) return { error:'Google Search Console not configured', data:[] };
    logger.info(`GSC: Fetching data for ${siteUrl}`);
    return {
      error: null, data: [],
      message: 'Google Search Console requires OAuth2 setup',
      live: false,
    };
  },

  parseConversions(googleData) {
    return (googleData || []).map(row => ({
      date:       row.segments?.date,
      campaign:   row.campaign?.name,
      clicks:     row.metrics?.clicks,
      impressions:row.metrics?.impressions,
      ctr:        row.metrics?.ctr,
      avgCpc:     row.metrics?.averageCpc / 1000000, // micros to currency
      conversions:row.metrics?.conversions,
      cost:       row.metrics?.costMicros / 1000000,
    }));
  },
};

module.exports = GoogleService;
