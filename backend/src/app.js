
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

// ==================================================
// 1. CORS CONFIGURATION
// ==================================================

const allowedOrigins = [
  'https://marketing-operating-softweres.onrender.com',
  'http://localhost:5173'
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`CORS: Origin not allowed: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS'
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization'
  ],

  optionsSuccessStatus: 204
};

// IMPORTANT:
// CORS must be before rate limiter and all API routes.
// cors() automatically handles OPTIONS preflight requests.
app.use(cors(corsOptions));

// ==================================================
// 2. SECURITY & GENERAL MIDDLEWARE
// ==================================================

app.use(helmet());

app.use(compression());

app.use(express.json({
  limit: '10mb'
}));

app.use(express.urlencoded({
  extended: true,
  limit: '10mb'
}));

app.use(mongoSanitize());

// ==================================================
// 3. REQUEST LOGGER
// ==================================================

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ==================================================
// 4. GLOBAL RATE LIMITER
// ==================================================

app.use(globalLimiter);

// ==================================================
// 5. STATIC FILES
// ==================================================

app.use(
  '/uploads',
  express.static(
    path.join(__dirname, '../uploads')
  )
);

// ==================================================
// 6. ROOT API ROUTE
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
      login: '/api/auth/login',
      leads: '/api/leads',
      users: '/api/users',
      dashboard: '/api/dashboard'
    }
  });
});

// ==================================================
// 7. SYSTEM & HEALTH ROUTES
// ==================================================

app.use(
  '/api/system',
  require('./routes/systemRoutes')
);

// ==================================================
// 8. AUTHENTICATION ROUTES
// ==================================================

app.use(
  '/api/auth',
  require('./routes/authRoutes')
);

// ==================================================
// 9. USER MANAGEMENT ROUTES
// ==================================================

app.use(
  '/api/users',
  require('./routes/userRoutes')
);

app.use(
  '/api/manage/users',
  require('./routes/userManagementRoutes')
);

app.use(
  '/api/roles',
  require('./routes/roleRoutes')
);

app.use(
  '/api/team',
  require('./routes/teamRoutes')
);

// ==================================================
// 10. LEADS & TASK MANAGEMENT
// ==================================================

app.use(
  '/api/leads',
  require('./routes/leadRoutes')
);

app.use(
  '/api/tasks',
  require('./routes/taskRoutes')
);

// ==================================================
// 11. CAMPAIGN & ADVERTISING ROUTES
// ==================================================

app.use(
  '/api/campaigns',
  require('./routes/campaignRoutes')
);

app.use(
  '/api/meta-ads',
  require('./routes/metaAdsRoutes')
);

app.use(
  '/api/google-ads',
  require('./routes/googleAdsRoutes')
);

app.use(
  '/api/linkedin-ads',
  require('./routes/linkedinAdsRoutes')
);

// ==================================================
// 12. MARKETING MANAGEMENT ROUTES
// ==================================================

app.use(
  '/api/email',
  require('./routes/emailRoutes')
);

app.use(
  '/api/social',
  require('./routes/socialRoutes')
);

app.use(
  '/api/seo',
  require('./routes/seoRoutes')
);

app.use(
  '/api/gbp',
  require('./routes/googleBusinessRoutes')
);

app.use(
  '/api/creatives',
  require('./routes/creativeRoutes')
);

// ==================================================
// 13. FINANCE & EXPENSE ROUTES
// ==================================================

app.use(
  '/api/expenses',
  require('./routes/expenseRoutes')
);

// ==================================================
// 14. DASHBOARD & REPORTING
// ==================================================

app.use(
  '/api/dashboard',
  require('./routes/dashboardRoutes')
);

app.use(
  '/api/reports',
  require('./routes/reportRoutes')
);

app.use(
  '/api/exports',
  require('./routes/exportRoutes')
);

// ==================================================
// 15. SETTINGS & NOTIFICATIONS
// ==================================================

app.use(
  '/api/notifications',
  require('./routes/notificationRoutes')
);

app.use(
  '/api/settings',
  require('./routes/settingsRoutes')
);

// ==================================================
// 16. INTEGRATIONS & WEBHOOKS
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
// 17. GLOBAL 404 HANDLER
// ==================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    status: 'fail',
    statusCode: 404,
    message: `Route ${req.originalUrl} not found`,
    method: req.method
  });
});

// ==================================================
// 18. GLOBAL ERROR HANDLER
// ==================================================

app.use(errorHandler);

// ==================================================
// 19. EXPORT EXPRESS APP
// ==================================================

module.exports = app;




// require('express-async-errors');

// const express       = require('express');
// const cors          = require('cors');
// const helmet        = require('helmet');
// const compression   = require('compression');
// const morgan        = require('morgan');
// const mongoSanitize = require('express-mongo-sanitize');
// const path          = require('path');

// const { globalLimiter } = require('./middleware/rateLimiter');
// const errorHandler      = require('./middleware/errorHandler');

// const app = express();

// // ==================================================
// // 1. CORS CONFIGURATION
// // ==================================================


// const allowedOrigins = [
//   'https://marketing-operating-softweres.onrender.com',
//   'http://localhost:5173'
// ];

// const corsOptions = {
//   origin: (origin, callback) => {
//     if (!origin || allowedOrigins.includes(origin)) {
//       return callback(null, true);
//     }

//     return callback(new Error('CORS: Origin not allowed'));
//   },
//   credentials: true,
//   methods: [
//     'GET',
//     'POST',
//     'PUT',
//     'PATCH',
//     'DELETE',
//     'OPTIONS'
//   ],
//   allowedHeaders: [
//     'Content-Type',
//     'Authorization'
//   ],
//   optionsSuccessStatus: 204
// };

// app.use(cors(corsOptions));


// // ==================================================
// // 2. SECURITY & MIDDLEWARE CONFIGURATION
// // ==================================================

// app.use(helmet());

// app.use(compression());

// app.use(express.json({
//   limit: '10mb'
// }));

// app.use(express.urlencoded({
//   extended: true,
//   limit: '10mb'
// }));

// app.use(mongoSanitize());

// app.use(globalLimiter);

// if (process.env.NODE_ENV !== 'test') {
//   app.use(morgan('dev'));
// }

// // ==================================================
// // 3. STATIC FILES
// // ==================================================

// app.use(
//   '/uploads',
//   express.static(path.join(__dirname, '../uploads'))
// );

// // ==================================================
// // 4. ROOT API ROUTE
// // ==================================================

// app.get('/', (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: 'Marketing Operating System API is running',
//     status: 'Online',
//     version: '3.0.0',
//     environment: process.env.NODE_ENV || 'production',
//     endpoints: {
//       health: '/api/system/health',
//       auth: '/api/auth',
//       login: '/api/auth/login',
//       leads: '/api/leads',
//       users: '/api/users',
//       dashboard: '/api/dashboard'
//     }
//   });
// });

// // ==================================================
// // 5. SYSTEM & HEALTH ROUTES
// // ==================================================

// app.use(
//   '/api/system',
//   require('./routes/systemRoutes')
// );

// // ==================================================
// // 6. AUTHENTICATION ROUTES
// // ==================================================

// app.use(
//   '/api/auth',
//   require('./routes/authRoutes')
// );

// // ==================================================
// // 7. USER MANAGEMENT ROUTES
// // ==================================================

// app.use('/api/users', require('./routes/userRoutes'));

// app.use(
//   '/api/manage/users',
//   require('./routes/userManagementRoutes')
// );

// app.use('/api/roles', require('./routes/roleRoutes'));

// app.use('/api/team', require('./routes/teamRoutes'));

// // ==================================================
// // 8. LEADS & TASK MANAGEMENT
// // ==================================================

// app.use('/api/leads', require('./routes/leadRoutes'));

// app.use('/api/tasks', require('./routes/taskRoutes'));

// // ==================================================
// // 9. CAMPAIGN & ADVERTISING ROUTES
// // ==================================================

// app.use('/api/campaigns', require('./routes/campaignRoutes'));

// app.use('/api/meta-ads', require('./routes/metaAdsRoutes'));

// app.use('/api/google-ads', require('./routes/googleAdsRoutes'));

// app.use('/api/linkedin-ads', require('./routes/linkedinAdsRoutes'));

// // ==================================================
// // 10. MARKETING MANAGEMENT ROUTES
// // ==================================================

// app.use('/api/email', require('./routes/emailRoutes'));

// app.use('/api/social', require('./routes/socialRoutes'));

// app.use('/api/seo', require('./routes/seoRoutes'));

// app.use('/api/gbp', require('./routes/googleBusinessRoutes'));

// app.use('/api/creatives', require('./routes/creativeRoutes'));

// // ==================================================
// // 11. FINANCE & EXPENSE ROUTES
// // ==================================================

// app.use('/api/expenses', require('./routes/expenseRoutes'));

// // ==================================================
// // 12. DASHBOARD & REPORTING
// // ==================================================

// app.use('/api/dashboard', require('./routes/dashboardRoutes'));

// app.use('/api/reports', require('./routes/reportRoutes'));

// app.use('/api/exports', require('./routes/exportRoutes'));

// // ==================================================
// // 13. SETTINGS & NOTIFICATIONS
// // ==================================================

// app.use('/api/notifications', require('./routes/notificationRoutes'));

// app.use('/api/settings', require('./routes/settingsRoutes'));

// // ==================================================
// // 14. INTEGRATIONS & WEBHOOKS
// // ==================================================

// app.use(
//   '/api/integrations',
//   require('./routes/liveIntegrationRoutes')
// );

// app.use(
//   '/api/webhooks',
//   require('./routes/webhookRoutes')
// );

// // ==================================================
// // 15. GLOBAL 404 HANDLER
// // ==================================================

// app.use((req, res) => {
//   res.status(404).json({
//     success: false,
//     message: `Route ${req.originalUrl} not found`,
//     method: req.method
//   });
// });

// // ==================================================
// // 16. GLOBAL ERROR HANDLER
// // ==================================================

// app.use(errorHandler);

// // ==================================================
// // 17. EXPORT EXPRESS APP
// // ==================================================

// module.exports = app;
