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
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials:true }));
app.use(compression());
app.use(express.json({ limit:'10mb' }));
app.use(express.urlencoded({ extended:true, limit:'10mb' }));
app.use(mongoSanitize());
app.use(globalLimiter);
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ── All Routes ────────────────────────────────────
app.use('/api/system',       require('./routes/systemRoutes'));
app.use('/api/auth',         require('./routes/authRoutes'));
app.use('/api/leads',        require('./routes/leadRoutes'));
app.use('/api/users',        require('./routes/userRoutes'));
app.use('/api/manage/users', require('./routes/userManagementRoutes'));
app.use('/api/expenses',     require('./routes/expenseRoutes'));
app.use('/api/campaigns',    require('./routes/campaignRoutes'));
app.use('/api/meta-ads',     require('./routes/metaAdsRoutes'));
app.use('/api/google-ads',   require('./routes/googleAdsRoutes'));
app.use('/api/linkedin-ads', require('./routes/linkedinAdsRoutes'));
app.use('/api/email',        require('./routes/emailRoutes'));
app.use('/api/social',       require('./routes/socialRoutes'));
app.use('/api/seo',          require('./routes/seoRoutes'));
app.use('/api/gbp',          require('./routes/googleBusinessRoutes'));
app.use('/api/creatives',    require('./routes/creativeRoutes'));
app.use('/api/tasks',        require('./routes/taskRoutes'));
app.use('/api/team',         require('./routes/teamRoutes'));
app.use('/api/roles',        require('./routes/roleRoutes'));
app.use('/api/notifications',require('./routes/notificationRoutes'));
app.use('/api/settings',     require('./routes/settingsRoutes'));
app.use('/api/dashboard',    require('./routes/dashboardRoutes'));
app.use('/api/reports',      require('./routes/reportRoutes'));
app.use('/api/exports',      require('./routes/exportRoutes'));
// Live integrations + webhooks
app.use('/api/integrations', require('./routes/liveIntegrationRoutes'));
app.use('/api/webhooks',     require('./routes/webhookRoutes'));

app.use('*', (req, res) =>
  res.status(404).json({ success:false, message:`Route ${req.originalUrl} not found` }));
app.use(errorHandler);
module.exports = app;
