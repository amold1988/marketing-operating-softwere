
import axios from 'axios';

// ==================================================
// 1. AXIOS INSTANCE
// ==================================================

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'https://mos-backend.onrender.com/api',

  timeout: 30000,

  headers: {
    'Content-Type': 'application/json'
  }
});

// ==================================================
// 2. REQUEST INTERCEPTOR
// ==================================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mos_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ==================================================
// 3. RESPONSE INTERCEPTOR
// ==================================================

api.interceptors.response.use(
  (response) => response,
  (err) => {
    const url = err.config?.url || '';

    const isAuthAttempt =
      /\/auth\/(login|verify-otp|resend-otp|forgot-password|reset-password)/.test(url);

    if (err.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem('mos_token');

      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(
      err.response?.data || {
        message: err.message || 'Network error'
      }
    );
  }
);

// ==================================================
// 4. AUTHENTICATION API
// ==================================================

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),

  forgotPassword: (data) =>
    api.post('/auth/forgot-password', data),

  resetPassword: (data) =>
    api.post('/auth/reset-password', data),

  verifyOTP: (data) =>
    api.post('/auth/verify-otp', data),

  resendOTP: (data) =>
    api.post('/auth/resend-otp', data),

  changePassword: (data) =>
    api.put('/auth/change-password', data),

  setup2FA: () =>
    api.post('/auth/setup-2fa'),

  disable2FA: (data) =>
    api.post('/auth/disable-2fa', data)
};

// ==================================================
// 5. DASHBOARD API
// ==================================================

export const dashboardAPI = {
  getOverview: (params) =>
    api.get('/dashboard/overview', { params }),

  getChannelPerformance: (params) =>
    api.get('/dashboard/channel-performance', { params }),

  getLeadTrends: (params) =>
    api.get('/dashboard/lead-trends', { params }),

  getMarketingSpend: (params) =>
    api.get('/dashboard/marketing-spend', { params })
};

// ==================================================
// 6. LEADS API
// ==================================================

export const leadsAPI = {
  getAll: (params) =>
    api.get('/leads', { params }),

  getById: (id) =>
    api.get(`/leads/${id}`),

  create: (data) =>
    api.post('/leads', data),

  update: (id, data) =>
    api.put(`/leads/${id}`, data),

  delete: (id) =>
    api.delete(`/leads/${id}`),

  assign: (id, data) =>
    api.post(`/leads/${id}/assign`, data),

  convert: (id, data) =>
    api.post(`/leads/${id}/convert`, data),

  import: (form) =>
    api.post('/leads/import', form, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }),

  getStats: (params) =>
    api.get('/leads/stats', { params }),

  followUp: (id, data) =>
    api.post(`/leads/${id}/follow-up`, data),

  addActivity: (id, data) =>
    api.post(`/leads/${id}/activity`, data),

  bulk: (data) =>
    api.post('/leads/bulk', data)
};

// ==================================================
// 7. USERS API
// ==================================================

export const usersAPI = {
  getAll: (params) =>
    api.get('/users', { params })
};

// ==================================================
// 8. USER MANAGEMENT API
// ==================================================

export const userMgmtAPI = {
  getAll: (params) =>
    api.get('/manage/users', { params }),

  getById: (id) =>
    api.get(`/manage/users/${id}`),

  create: (data) =>
    api.post('/manage/users', data),

  update: (id, data) =>
    api.put(`/manage/users/${id}`, data),

  toggleStatus: (id) =>
    api.put(`/manage/users/${id}/toggle-status`),

  resetPassword: (id, data) =>
    api.put(`/manage/users/${id}/reset-password`, data),

  getRoles: () =>
    api.get('/manage/users/roles'),

  getActivityLogs: (params) =>
    api.get('/manage/users/activity-logs', { params })
};

// ==================================================
// 9. CAMPAIGNS API
// ==================================================

export const campaignsAPI = {
  getAll: (params) =>
    api.get('/campaigns', { params }),

  getById: (id) =>
    api.get(`/campaigns/${id}`),

  create: (data) =>
    api.post('/campaigns', data),

  update: (id, data) =>
    api.put(`/campaigns/${id}`, data),

  delete: (id) =>
    api.delete(`/campaigns/${id}`),

  getStats: (params) =>
    api.get('/campaigns/stats', { params })
};

// ==================================================
// 10. CHANNEL API FACTORY
// ==================================================

const makeChannelAPI = (base) => ({
  getAll: (params) =>
    api.get(`/${base}`, { params }),

  getById: (id) =>
    api.get(`/${base}/${id}`),

  create: (data) =>
    api.post(`/${base}`, data),

  update: (id, data) =>
    api.put(`/${base}/${id}`, data),

  delete: (id) =>
    api.delete(`/${base}/${id}`),

  getSummary: (params) =>
    api.get(`/${base}/summary`, { params }),

  getTrend: (params) =>
    api.get(`/${base}/trend`, { params })
});

export const metaAdsAPI = makeChannelAPI('meta-ads');

export const googleAdsAPI = makeChannelAPI('google-ads');

export const linkedinAdsAPI = makeChannelAPI('linkedin-ads');

export const emailAPI = {
  ...makeChannelAPI('email'),

  getSummary: (params) =>
    api.get('/email/summary', { params })
};

export const socialAPI = {
  ...makeChannelAPI('social'),

  getSummary: (params) =>
    api.get('/social/summary', { params })
};

// ==================================================
// 11. SEO API
// ==================================================

export const seoAPI = {
  getProjects: (params) =>
    api.get('/seo/projects', { params }),

  createProject: (data) =>
    api.post('/seo/projects', data),

  updateProject: (id, data) =>
    api.put(`/seo/projects/${id}`, data),

  getKeywords: (params) =>
    api.get('/seo/keywords', { params }),

  createKeyword: (data) =>
    api.post('/seo/keywords', data),

  updateKeyword: (id, data) =>
    api.put(`/seo/keywords/${id}`, data),

  deleteKeyword: (id) =>
    api.delete(`/seo/keywords/${id}`),

  getKeywordStats: (params) =>
    api.get('/seo/keywords/stats', { params })
};

// ==================================================
// 12. REPORTS API
// ==================================================

export const reportsAPI = {
  getSummary: (params) =>
    api.get('/reports/summary', { params }),

  getChannelPerformance: (params) =>
    api.get('/reports/channel-performance', { params }),

  getCampaignPerformance: (params) =>
    api.get('/reports/campaign-performance', { params }),

  getMonthlyTrend: (params) =>
    api.get('/reports/monthly-trend', { params }),

  getLeadSources: (params) =>
    api.get('/reports/lead-sources', { params }),

  getEmployeePerformance: (params) =>
    api.get('/reports/employee-performance', { params }),

  getDataQuality: () =>
    api.get('/reports/data-quality'),

  getManagementSummary: (params) =>
    api.get('/reports/management-summary', { params }),

  generate: (data) =>
    api.post('/reports/generate', data)
};

// ==================================================
// 13. EXPORTS API
// ==================================================

export const exportsAPI = {
  pdf: (params) =>
    api.get('/exports/pdf', {
      params,
      responseType: 'blob'
    }),

  excel: (params) =>
    api.get('/exports/excel', {
      params,
      responseType: 'blob'
    }),

  csv: (params) =>
    api.get('/exports/csv', {
      params,
      responseType: 'blob'
    })
};

// ==================================================
// 14. NOTIFICATIONS API
// ==================================================

export const notificationsAPI = {
  getAll: (params) =>
    api.get('/notifications', { params }),

  getUnreadCount: () =>
    api.get('/notifications/unread-count'),

  markRead: (id) =>
    api.put(`/notifications/${id}/read`),

  markAllRead: () =>
    api.put('/notifications/mark-all-read'),

  delete: (id) =>
    api.delete(`/notifications/${id}`),

  create: (data) =>
    api.post('/notifications', data)
};

// ==================================================
// 15. SETTINGS API
// ==================================================

export const settingsAPI = {
  getAll: () =>
    api.get('/settings'),

  update: (data) =>
    api.put('/settings', data),

  getSystemInfo: () =>
    api.get('/settings/system-info'),

  testEmail: (data) =>
    api.post('/settings/test-email', data),

  getIntegrations: () =>
    api.get('/settings/integrations'),

  saveIntegration: (data) =>
    api.post('/settings/integrations', data),

  testIntegration: (id) =>
    api.post(`/settings/integrations/${id}/test`),

  disconnectIntegration: (id) =>
    api.delete(`/settings/integrations/${id}`),

  getWebhookInfo: () =>
    api.get('/settings/integrations/webhook-info')
};

// ==================================================
// 16. LIVE INTEGRATIONS API
// ==================================================

export const liveAPI = {
  getStatus: () =>
    api.get('/integrations/status'),

  syncMetaCampaigns: () =>
    api.get('/integrations/meta/campaigns'),

  syncMetaLeads: (params) =>
    api.post('/integrations/meta/sync-leads', {}, { params }),

  syncIndiaMART: (params) =>
    api.post('/integrations/indiamart/sync', {}, { params }),

  getGSCData: (params) =>
    api.get('/integrations/google/gsc', { params })
};

// ==================================================
// 17. GOOGLE BUSINESS PROFILE API
// ==================================================

export const gbpAPI = {
  getAll: (params) =>
    api.get('/gbp', { params }),

  getOne: (id) =>
    api.get(`/gbp/${id}`),

  create: (data) =>
    api.post('/gbp', data),

  update: (id, data) =>
    api.put(`/gbp/${id}`, data),

  delete: (id) =>
    api.delete(`/gbp/${id}`),

  getSummary: () =>
    api.get('/gbp/summary')
};

// ==================================================
// 18. CREATIVE REQUESTS API
// ==================================================

export const creativesAPI = {
  getAll: (params) =>
    api.get('/creatives', { params }),

  getOne: (id) =>
    api.get(`/creatives/${id}`),

  create: (data) =>
    api.post('/creatives', data),

  update: (id, data) =>
    api.put(`/creatives/${id}`, data),

  assign: (id, data) =>
    api.post(`/creatives/${id}/assign`, data),

  start: (id) =>
    api.post(`/creatives/${id}/start`),

  submitDraft: (id, data) =>
    api.post(`/creatives/${id}/submit`, data),

  approve: (id, data) =>
    api.post(`/creatives/${id}/approve`, data),

  requestChanges: (id, data) =>
    api.post(`/creatives/${id}/changes`, data),

  getStats: () =>
    api.get('/creatives/stats')
};

// ==================================================
// 19. TASKS API
// ==================================================

export const tasksAPI = {
  getAll: (params) =>
    api.get('/tasks', { params }),

  getOne: (id) =>
    api.get(`/tasks/${id}`),

  create: (data) =>
    api.post('/tasks', data),

  update: (id, data) =>
    api.put(`/tasks/${id}`, data),

  delete: (id) =>
    api.delete(`/tasks/${id}`),

  start: (id) =>
    api.post(`/tasks/${id}/start`),

  submit: (id, data) =>
    api.post(`/tasks/${id}/submit`, data),

  verify: (id, data) =>
    api.post(`/tasks/${id}/verify`, data),

  resubmit: (id, data) =>
    api.post(`/tasks/${id}/resubmit`, data),

  comment: (id, data) =>
    api.post(`/tasks/${id}/comment`, data),

  getStats: (params) =>
    api.get('/tasks/stats', { params }),

  getLeaderboard: (params) =>
    api.get('/tasks/leaderboard', { params })
};

// ==================================================
// 20. TEAM API
// ==================================================

export const teamAPI = {
  getAll: (params) =>
    api.get('/team', { params }),

  getOne: (id) =>
    api.get(`/team/${id}`),

  create: (data) =>
    api.post('/team', data),

  update: (id, data) =>
    api.put(`/team/${id}`, data),

  getLeaderboard: (params) =>
    api.get('/team/leaderboard', { params }),

  getPerformance: () =>
    api.get('/team/performance')
};

// ==================================================
// 21. ROLES & PERMISSIONS API
// ==================================================

export const rolesAPI = {
  getAll: () =>
    api.get('/roles'),

  update: (role, data) =>
    api.put(`/roles/${role}`, data),

  getMyPermissions: () =>
    api.get('/roles/my-permissions')
};

// ==================================================
// 22. DEFAULT EXPORT
// ==================================================

export default api;