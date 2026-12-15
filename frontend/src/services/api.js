
import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'https://mos-backend.onrender.com/api',

  timeout: 30000,

  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mos_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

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

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  resendOTP: (data) => api.post('/auth/resend-otp', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  setup2FA: () => api.post('/auth/setup-2fa'),
  disable2FA: (data) => api.post('/auth/disable-2fa', data)
};

export default api;


// import axios from 'axios';

// const api = axios.create({
//   baseURL: import.meta.env.VITE_API_URL || '/api',
//   timeout: 15000,
//   headers: { 'Content-Type': 'application/json' },
// });

// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem('mos_token');
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

// api.interceptors.response.use(
//   (res) => res,
//   (err) => {
//     const url = err.config?.url || '';
//     const isAuthAttempt = /\/auth\/(login|verify-otp|resend-otp|forgot-password|reset-password)/.test(url);
//     if (err.response?.status === 401 && !isAuthAttempt) {
//       localStorage.removeItem('mos_token');
//       if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
//     }
//     return Promise.reject(err.response?.data || { message: 'Network error' });
//   }
// );

// // ── Auth ───────────────────────────────────
// export const authAPI = {
//   login:          (data) => api.post('/auth/login',   data),
//   logout:         ()     => api.post('/auth/logout'),
//   getMe:          ()     => api.get('/auth/me'),
//   updatePassword: (data) => api.put('/auth/password', data),
// };

// // ── Leads ──────────────────────────────────
// export const leadsAPI = {
//   getAll:   (params) => api.get('/leads',           { params }),
//   getById:  (id)     => api.get(`/leads/${id}`),
//   create:   (data)   => api.post('/leads',           data),
//   update:   (id,data)=> api.put(`/leads/${id}`,     data),
//   delete:   (id)     => api.delete(`/leads/${id}`),
//   assign:   (id,data)=> api.post(`/leads/${id}/assign`,  data),
//   convert:  (id,data)=> api.post(`/leads/${id}/convert`, data),
//   import:   (form)   => api.post('/leads/import', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
// };

// // ── Dashboard ──────────────────────────────
// export const dashboardAPI = {
//   getOverview:          (p) => api.get('/dashboard/overview',            { params: p }),
//   getChannelPerformance:(p) => api.get('/dashboard/channel-performance', { params: p }),
//   getLeadTrends:        (p) => api.get('/dashboard/lead-trends',         { params: p }),
//   getMarketingSpend:    (p) => api.get('/dashboard/marketing-spend',     { params: p }),
// };

// // ── System ─────────────────────────────────
// export const systemAPI = {
//   health: () => api.get('/system/health'),
// };

// export default api;

// // ── Leads extra ────────────────────────────
// leadsAPI.getStats  = (params) => api.get('/leads/stats',  { params });
// leadsAPI.followUp  = (id, data) => api.post(`/leads/${id}/follow-up`, data);
// leadsAPI.addActivity = (id, data) => api.post(`/leads/${id}/activity`, data);
// leadsAPI.bulk      = (data) => api.post('/leads/bulk', data);

// // ── Users (for assign dropdown) ────────────
// export const usersAPI = {
//   getAll: (params) => api.get('/users', { params }),
// };

// // ── Reports ────────────────────────────────
// export const reportsAPI = {
//   getSummary:             (p) => api.get('/reports/summary',              { params: p }),
//   getChannelPerformance:  (p) => api.get('/reports/channel-performance',  { params: p }),
//   getCampaignPerformance: (p) => api.get('/reports/campaign-performance', { params: p }),
//   getMonthlyTrend:        (p) => api.get('/reports/monthly-trend',        { params: p }),
//   getLeadSources:         (p) => api.get('/reports/lead-sources',         { params: p }),
//   getEmployeePerformance: (p) => api.get('/reports/employee-performance', { params: p }),
//   getDataQuality:         ()  => api.get('/reports/data-quality'),
//   getManagementSummary:   (p) => api.get('/reports/management-summary',   { params: p }),
//   generate:               (d) => api.post('/reports/generate', d),
// };

// export const exportsAPI = {
//   pdf:   (p) => api.get('/exports/pdf',   { params: p, responseType: 'blob' }),
//   excel: (p) => api.get('/exports/excel', { params: p, responseType: 'blob' }),
//   csv:   (p) => api.get('/exports/csv',   { params: p, responseType: 'blob' }),
// };

// // ── Campaigns ──────────────────────────────
// export const campaignsAPI = {
//   getAll:   (p) => api.get('/campaigns',         { params:p }),
//   getById:  (id)=> api.get(`/campaigns/${id}`),
//   create:   (d) => api.post('/campaigns',         d),
//   update:   (id,d)=>api.put(`/campaigns/${id}`,  d),
//   delete:   (id)=> api.delete(`/campaigns/${id}`),
//   getStats: (p) => api.get('/campaigns/stats',   { params:p }),
// };

// // ── Channel Reports ────────────────────────
// const makeChannelAPI = (base) => ({
//   getAll:    (p) => api.get(`/${base}`,           { params:p }),
//   getById:   (id)=> api.get(`/${base}/${id}`),
//   create:    (d) => api.post(`/${base}`,           d),
//   update:    (id,d)=>api.put(`/${base}/${id}`,    d),
//   delete:    (id)=> api.delete(`/${base}/${id}`),
//   getSummary:(p) => api.get(`/${base}/summary`,   { params:p }),
//   getTrend:  (p) => api.get(`/${base}/trend`,     { params:p }),
// });

// export const metaAdsAPI     = makeChannelAPI('meta-ads');
// export const googleAdsAPI   = makeChannelAPI('google-ads');
// export const linkedinAdsAPI = makeChannelAPI('linkedin-ads');
// export const emailAPI       = { ...makeChannelAPI('email'), getSummary:(p)=>api.get('/email/summary',{params:p}) };
// export const socialAPI      = { ...makeChannelAPI('social'), getSummary:(p)=>api.get('/social/summary',{params:p}) };
// export const seoAPI = {
//   getProjects:    (p) => api.get('/seo/projects',          { params:p }),
//   createProject:  (d) => api.post('/seo/projects',          d),
//   updateProject:  (id,d)=>api.put(`/seo/projects/${id}`,   d),
//   getKeywords:    (p) => api.get('/seo/keywords',          { params:p }),
//   createKeyword:  (d) => api.post('/seo/keywords',          d),
//   updateKeyword:  (id,d)=>api.put(`/seo/keywords/${id}`,   d),
//   deleteKeyword:  (id)=> api.delete(`/seo/keywords/${id}`),
//   getKeywordStats:(p) => api.get('/seo/keywords/stats',    { params:p }),
// };

// // ── Notifications ──────────────────────────
// export const notificationsAPI = {
//   getAll:        (p) => api.get('/notifications',           { params:p }),
//   getUnreadCount:()  => api.get('/notifications/unread-count'),
//   markRead:      (id)=> api.put(`/notifications/${id}/read`),
//   markAllRead:   ()  => api.put('/notifications/mark-all-read'),
//   delete:        (id)=> api.delete(`/notifications/${id}`),
//   create:        (d) => api.post('/notifications', d),
// };

// // ── User Management ────────────────────────
// export const userMgmtAPI = {
//   getAll:          (p) => api.get('/manage/users',              { params:p }),
//   getById:         (id)=> api.get(`/manage/users/${id}`),
//   create:          (d) => api.post('/manage/users',              d),
//   update:          (id,d)=>api.put(`/manage/users/${id}`,       d),
//   toggleStatus:    (id)=> api.put(`/manage/users/${id}/toggle-status`),
//   resetPassword:   (id,d)=>api.put(`/manage/users/${id}/reset-password`, d),
//   getRoles:        ()  => api.get('/manage/users/roles'),
//   getActivityLogs: (p) => api.get('/manage/users/activity-logs', { params:p }),
// };

// // ── Settings ───────────────────────────────
// export const settingsAPI = {
//   getAll:           ()  => api.get('/settings'),
//   update:           (d) => api.put('/settings', d),
//   getSystemInfo:    ()  => api.get('/settings/system-info'),
//   testEmail:        (d) => api.post('/settings/test-email', d),
//   getIntegrations:  ()  => api.get('/settings/integrations'),
//   saveIntegration:  (d) => api.post('/settings/integrations', d),
//   testIntegration:  (id)=> api.post(`/settings/integrations/${id}/test`),
//   disconnectIntegration:(id)=>api.delete(`/settings/integrations/${id}`),
//   getWebhookInfo:   ()  => api.get('/settings/integrations/webhook-info'),
// };

// // ── Auth extra methods ─────────────────────────
// authAPI.forgotPassword = (d) => api.post('/auth/forgot-password', d);
// authAPI.resetPassword  = (d) => api.post('/auth/reset-password',  d);
// authAPI.changePassword = (d) => api.put('/auth/change-password',  d);
// authAPI.verifyOTP      = (d) => api.post('/auth/verify-otp',      d);
// authAPI.resendOTP      = (d) => api.post('/auth/resend-otp',      d);
// authAPI.setup2FA       = ()  => api.post('/auth/setup-2fa');
// authAPI.disable2FA     = (d) => api.post('/auth/disable-2fa',     d);

// // ── Live Integrations ──────────────────────────
// export const liveAPI = {
//   getStatus:         ()  => api.get('/integrations/status'),
//   syncMetaCampaigns: ()  => api.get('/integrations/meta/campaigns'),
//   syncMetaLeads:     (p) => api.post('/integrations/meta/sync-leads', {}, { params:p }),
//   syncIndiaMART:     (p) => api.post('/integrations/indiamart/sync',  {}, { params:p }),
//   getGSCData:        (p) => api.get('/integrations/google/gsc',       { params:p }),
// };


// // ── Google Business Profile ────────────────
// export const gbpAPI = {
//   getAll:     (p)    => api.get('/gbp',          { params: p }),
//   getOne:     (id)   => api.get(`/gbp/${id}`),
//   create:     (d)    => api.post('/gbp',          d),
//   update:     (id,d) => api.put(`/gbp/${id}`,     d),
//   delete:     (id)   => api.delete(`/gbp/${id}`),
//   getSummary: ()     => api.get('/gbp/summary'),
// };

// // ── Creative Requests ──────────────────────
// export const creativesAPI = {
//   getAll:         (p)    => api.get('/creatives',                { params: p }),
//   getOne:         (id)   => api.get(`/creatives/${id}`),
//   create:         (d)    => api.post('/creatives',                d),
//   update:         (id,d) => api.put(`/creatives/${id}`,           d),
//   assign:         (id,d) => api.post(`/creatives/${id}/assign`,   d),
//   start:          (id)   => api.post(`/creatives/${id}/start`),
//   submitDraft:    (id,d) => api.post(`/creatives/${id}/submit`,   d),
//   approve:        (id,d) => api.post(`/creatives/${id}/approve`,  d),
//   requestChanges: (id,d) => api.post(`/creatives/${id}/changes`,  d),
//   getStats:       ()     => api.get('/creatives/stats'),
// };

// // ── Tasks ──────────────────────────────────
// export const tasksAPI = {
//   getAll:         (p)    => api.get('/tasks',                 { params: p }),
//   getOne:         (id)   => api.get(`/tasks/${id}`),
//   create:         (d)    => api.post('/tasks',                 d),
//   update:         (id,d) => api.put(`/tasks/${id}`,            d),
//   delete:         (id)   => api.delete(`/tasks/${id}`),
//   start:          (id)   => api.post(`/tasks/${id}/start`),
//   submit:         (id,d) => api.post(`/tasks/${id}/submit`,    d),
//   verify:         (id,d) => api.post(`/tasks/${id}/verify`,    d),
//   resubmit:       (id,d) => api.post(`/tasks/${id}/resubmit`,  d),
//   comment:        (id,d) => api.post(`/tasks/${id}/comment`,   d),
//   getStats:       (p)    => api.get('/tasks/stats',            { params: p }),
//   getLeaderboard: (p)    => api.get('/tasks/leaderboard',      { params: p }),
// };

// // ── Team ───────────────────────────────────
// export const teamAPI = {
//   getAll:         (p)    => api.get('/team',               { params: p }),
//   getOne:         (id)   => api.get(`/team/${id}`),
//   create:         (d)    => api.post('/team',               d),
//   update:         (id,d) => api.put(`/team/${id}`,          d),
//   getLeaderboard: (p)    => api.get('/team/leaderboard',    { params: p }),
//   getPerformance: ()     => api.get('/team/performance'),
// };

// // ── Roles & Permissions ────────────────────
// export const rolesAPI = {
//   getAll:           ()        => api.get('/roles'),
//   update:           (role,d)  => api.put(`/roles/${role}`, d),
//   getMyPermissions: ()        => api.get('/roles/my-permissions'),
// };
