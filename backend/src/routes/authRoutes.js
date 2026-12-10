const router = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/login',            authLimiter, c.login);
router.post('/verify-otp',       authLimiter, c.verifyOTP);
router.post('/resend-otp',       authLimiter, c.resendOTP);
router.post('/forgot-password',  authLimiter, c.forgotPassword);
router.post('/reset-password',   authLimiter, c.resetPassword);
router.post('/logout',           protect,     c.logout);
router.get('/me',                protect,     c.getMe);
router.put('/change-password',   protect,     c.changePassword);
router.post('/setup-2fa',        protect,     c.setup2FA);
router.post('/disable-2fa',      protect,     c.disable2FA);
module.exports = router;
