
require('express-async-errors');

const express       = require('express');
const cors          = require('cors');

const helmet        = require('helmet');
const compression   = require('compression');
const morgan        = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const path          = require('path');

const { globalLimiter } = require('./middleware/rateLimiter');
const errorHandler      = require('./middleware/errorHandler');

const app = express();
const allowedOrigins = [
  'https://marketing-operating-softweres.onrender.com',
  'http://localhost:5173'
];

const corsOptions = {
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
// ==================================================
// 1. SECURITY & MIDDLEWARE CONFIGURATION
// ==================================================

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map(url => url.trim())
    : 'http://localhost:5173',
  credentials: true
}));

app.use(compression());

app.use(express.json({ limit: '10mb' }));

app.use(express.urlencoded({
  extended: true,
  limit: '10mb'
}));

app.use(mongoSanitize());

app.use(globalLimiter);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ==================================================
// 2. STATIC FILES
// ==================================================

app.use(
  '/uploads',
  express.static(path.join(__dirname, '../uploads'))
);

// ==================================================
// 3. ROOT API ROUTE
// ==================================================

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Marketing Operating System API is running',
    status: 'Online',
    version: '3.0.0',
    environment: process.env.NODE_ENV || 'production',
    endpoints: {
      health: '/api/system/health',
      auth: '/api/auth',
      leads: '/api/leads',
      users: '/api/users',
      dashboard: '/api/dashboard'
    }
  });
});

// ==================================================
// 4. SYSTEM & HEALTH ROUTES
// ==================================================

app.use(
  '/api/system',
  require('./routes/systemRoutes')
);

// ==================================================
// 5. AUTHENTICATION ROUTES
// ==================================================

app.use(
  '/api/auth',
  require('./routes/authRoutes')
);

// ==================================================
// 6. USER MANAGEMENT ROUTES
// ==================================================

app.use('/api/users', require('./routes/userRoutes'));

app.use(
  '/api/manage/users',
  require('./routes/userManagementRoutes')
);

app.use('/api/roles', require('./routes/roleRoutes'));

app.use('/api/team', require('./routes/teamRoutes'));

// ==================================================
// 7. LEADS & TASK MANAGEMENT
// ==================================================

app.use('/api/leads', require('./routes/leadRoutes'));

app.use('/api/tasks', require('./routes/taskRoutes'));

// ==================================================
// 8. CAMPAIGN & ADVERTISING ROUTES
// ==================================================

app.use('/api/campaigns', require('./routes/campaignRoutes'));

app.use('/api/meta-ads', require('./routes/metaAdsRoutes'));

app.use('/api/google-ads', require('./routes/googleAdsRoutes'));

app.use('/api/linkedin-ads', require('./routes/linkedinAdsRoutes'));

// ==================================================
// 9. MARKETING MANAGEMENT ROUTES
// ==================================================

app.use('/api/email', require('./routes/emailRoutes'));

app.use('/api/social', require('./routes/socialRoutes'));

app.use('/api/seo', require('./routes/seoRoutes'));

app.use('/api/gbp', require('./routes/googleBusinessRoutes'));

app.use('/api/creatives', require('./routes/creativeRoutes'));

// ==================================================
// 10. FINANCE & EXPENSE ROUTES
// ==================================================

app.use('/api/expenses', require('./routes/expenseRoutes'));

// ==================================================
// 11. DASHBOARD & REPORTING
// ==================================================

app.use('/api/dashboard', require('./routes/dashboardRoutes'));

app.use('/api/reports', require('./routes/reportRoutes'));

app.use('/api/exports', require('./routes/exportRoutes'));

// ==================================================
// 12. SETTINGS & NOTIFICATIONS
// ==================================================

app.use('/api/notifications', require('./routes/notificationRoutes'));

app.use('/api/settings', require('./routes/settingsRoutes'));

// ==================================================
// 13. INTEGRATIONS & WEBHOOKS
// ==================================================

app.use(
  '/api/integrations',
  require('./routes/liveIntegrationRoutes')
);

app.use(
  '/api/webhooks',
  require('./routes/webhookRoutes')
);

// ==================================================
// 14. GLOBAL 404 HANDLER
// ==================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ==================================================
// 15. GLOBAL ERROR HANDLER
// ==================================================

app.use(errorHandler);

// ==================================================
// 16. EXPORT EXPRESS APP
// ==================================================

module.exports = app;
