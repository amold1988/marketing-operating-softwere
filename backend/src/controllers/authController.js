const crypto       = require('crypto');
const User         = require('../models/User');
const EmailService = require('../services/email/emailService');
const { generateToken } = require('../middleware/auth');
const { success, error } = require('../utils/apiResponse');
const catchAsync   = require('../utils/catchAsync');
const AppError     = require('../utils/appError');

// ── POST /api/auth/login ──────────────────────────
exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) return next(new AppError('Email and password required', 400));

  const user = await User.findOne({ email, isActive:true }).select('+password +otp +otpExpiry +twoFAEnabled');
  if (!user) return next(new AppError('Invalid email or password', 401));

  // Check account lock
  if (user.isLocked()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return next(new AppError(`Account locked. Try again in ${mins} minute(s)`, 423));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    await user.incrementLoginAttempts();
    return next(new AppError('Invalid email or password', 401));
  }
  await user.resetLoginAttempts();

  // ── 2FA Enabled → Send OTP ───────────────────────
  if (user.twoFAEnabled) {
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave:false });
    const isDev = process.env.NODE_ENV === 'development';
    let emailSent = false;
    try {
      const sent = await EmailService.sendOTP(user, otp, 'login');
      emailSent = !(sent && sent.simulated);
    } catch (e) { emailSent = false; }
    // SECURITY: in production the OTP must only ever travel by e-mail. If the mail could not be
    // sent (SMTP not configured / down) we refuse the login instead of leaking the code in the response.
    if (!emailSent && !isDev) {
      user.otp = undefined; user.otpExpiry = undefined;
      await user.save({ validateBeforeSave:false });
      return next(new AppError('Could not send the verification code. E-mail (SMTP) is not configured or unavailable — please contact the administrator.', 503));
    }
    return success(res, {
      requiresTwoFA: true,
      userId:        user._id,
      email:         user.email.replace(/(.{2}).+(@.+)/, '$1***$2'),
      ...(isDev && { devOtp: otp }),   // development only
    }, 'OTP sent to your email');
  }

  // ── Normal login ─────────────────────────────────
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave:false });
  const token = generateToken(user._id);
  success(res, { token, user:user.toJSON() }, 'Login successful');
});

// ── POST /api/auth/verify-otp ─────────────────────
exports.verifyOTP = catchAsync(async (req, res, next) => {
  const { userId, otp } = req.body;
  if (!userId || !otp) return next(new AppError('User ID and OTP required', 400));

  const user = await User.findById(userId).select('+otp +otpExpiry +otpAttempts');
  if (!user) return next(new AppError('Invalid request', 400));

  const result = user.verifyOTP(otp.toString().trim());
  if (!result.valid) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save({ validateBeforeSave:false });
    return next(new AppError(result.reason, 400));
  }

  // Clear OTP
  user.otp = undefined; user.otpExpiry = undefined; user.otpAttempts = 0;
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave:false });

  const token = generateToken(user._id);
  success(res, { token, user:user.toJSON() }, 'Login successful');
});

// ── POST /api/auth/resend-otp ─────────────────────
exports.resendOTP = catchAsync(async (req, res, next) => {
  const { userId } = req.body;
  const user = await User.findById(userId).select('+otp +otpExpiry');
  if (!user) return next(new AppError('Invalid request', 400));

  const otp = user.generateOTP();
  await user.save({ validateBeforeSave:false });
  await EmailService.sendOTP(user, otp, 'login');
  success(res, {
    ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
  }, 'OTP resent to your email');
});

// ── POST /api/auth/forgot-password ───────────────
exports.forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email, isActive:true });
  // Always return 200 (don't reveal if email exists)
  if (!user) return success(res, {}, 'If this email exists, reset instructions will be sent');

  const rawToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave:false });

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;
  try {
    await EmailService.sendPasswordResetLink(user, resetUrl);
  } catch(e) {
    user.resetPasswordToken = undefined; user.resetPasswordExpiry = undefined;
    await user.save({ validateBeforeSave:false });
    return next(new AppError('Email could not be sent. Please try again.', 500));
  }
  success(res, {
    ...(process.env.NODE_ENV === 'development' && { devResetUrl: resetUrl }),
  }, 'Password reset instructions sent to your email');
});

// ── POST /api/auth/reset-password ────────────────
exports.resetPassword = catchAsync(async (req, res, next) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return next(new AppError('Token and new password required', 400));
  if (newPassword.length < 8) return next(new AppError('Password must be at least 8 characters', 400));

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken:  hashedToken,
    resetPasswordExpiry: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpiry');

  if (!user) return next(new AppError('Invalid or expired reset token', 400));

  user.password            = newPassword;
  user.resetPasswordToken  = undefined;
  user.resetPasswordExpiry = undefined;
  await user.save();

  const jwtToken = generateToken(user._id);
  success(res, { token:jwtToken, user:user.toJSON() }, 'Password reset successful');
});

// ── POST /api/auth/change-password ───────────────
exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return next(new AppError('Both passwords required', 400));
  if (newPassword.length < 8) return next(new AppError('New password must be at least 8 characters', 400));

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword)))
    return next(new AppError('Current password is incorrect', 400));

  user.password = newPassword;
  await user.save();
  const token = generateToken(user._id);
  success(res, { token }, 'Password changed successfully');
});

// ── POST /api/auth/setup-2fa ──────────────────────
exports.setup2FA = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  user.twoFAEnabled = true;
  user.twoFAMethod  = 'email';
  await user.save();
  success(res, { twoFAEnabled:true }, 'Two-Factor Authentication enabled');
});

// ── POST /api/auth/disable-2fa ────────────────────
exports.disable2FA = catchAsync(async (req, res, next) => {
  const { password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(password)))
    return next(new AppError('Incorrect password', 400));
  user.twoFAEnabled = false;
  await user.save();
  success(res, { twoFAEnabled:false }, 'Two-Factor Authentication disabled');
});

// ── GET /api/auth/me ──────────────────────────────
exports.getMe = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  success(res, { user });
});

// ── POST /api/auth/logout ─────────────────────────
exports.logout = catchAsync(async (req, res) => {
  success(res, {}, 'Logged out successfully');
});
