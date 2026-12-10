const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');

const userSchema = new mongoose.Schema({
  name:           { type:String, required:true, trim:true },
  email:          { type:String, required:true, unique:true, lowercase:true, trim:true },
  password:       { type:String, required:true, minlength:8, select:false },
  role:           { type:String, enum:['super_admin','admin','marketing_executive','designer','management'], default:'marketing_executive' },
  phone:          { type:String, trim:true },
  avatar:         { type:String },
  department:     { type:String, trim:true },
  isActive:       { type:Boolean, default:true },
  lastLogin:      { type:Date },
  loginAttempts:  { type:Number, default:0 },
  lockUntil:      { type:Date },
  permissions:    [{ type:String }],
  createdBy:      { type:mongoose.Schema.Types.ObjectId, ref:'User' },

  // ── 2-Factor Authentication ────────────────────────
  twoFAEnabled:   { type:Boolean, default:false },
  twoFAMethod:    { type:String, enum:['email','totp'], default:'email' },
  twoFASecret:    { type:String, select:false },  // For TOTP (Google Authenticator)
  twoFAVerified:  { type:Boolean, default:false },

  // ── OTP (Email-based 2FA) ──────────────────────────
  otp:            { type:String, select:false },
  otpExpiry:      { type:Date,   select:false },
  otpAttempts:    { type:Number, default:0 },

  // ── Password Reset ─────────────────────────────────
  resetPasswordToken:  { type:String, select:false },
  resetPasswordExpiry: { type:Date,   select:false },
  passwordChangedAt:   { type:Date },

  // ── Session Tokens ─────────────────────────────────
  refreshToken:   { type:String, select:false },
}, { timestamps:true });

// ── Hooks ──────────────────────────────────────────
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password        = await bcrypt.hash(this.password, Number(process.env.BCRYPT_ROUNDS)||12);
  this.passwordChangedAt = new Date();
  next();
});

// ── Methods ────────────────────────────────────────
userSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit
  this.otp        = otp;
  this.otpExpiry  = new Date(Date.now() + (Number(process.env.OTP_EXPIRES_MINUTES)||10) * 60 * 1000);
  this.otpAttempts= 0;
  return otp;
};

userSchema.methods.verifyOTP = function(inputOtp) {
  if (!this.otp || !this.otpExpiry)              return { valid:false, reason:'No OTP generated' };
  if (new Date() > this.otpExpiry)               return { valid:false, reason:'OTP expired' };
  if (this.otpAttempts >= 5)                     return { valid:false, reason:'Too many attempts' };
  if (this.otp !== inputOtp.toString())          return { valid:false, reason:'Invalid OTP' };
  return { valid:true };
};

userSchema.methods.generatePasswordResetToken = function() {
  const token     = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken  = crypto.createHash('sha256').update(token).digest('hex');
  this.resetPasswordExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 min
  return token; // Return unhashed token (sent via email)
};

userSchema.methods.isLocked = function() {
  return this.lockUntil && this.lockUntil > new Date();
};

userSchema.methods.incrementLoginAttempts = async function() {
  this.loginAttempts += 1;
  if (this.loginAttempts >= 5) {
    this.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // Lock 15 min
  }
  await this.save();
};

userSchema.methods.resetLoginAttempts = async function() {
  this.loginAttempts = 0;
  this.lockUntil     = undefined;
  await this.save();
};

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password; delete obj.otp; delete obj.otpExpiry;
  delete obj.resetPasswordToken; delete obj.resetPasswordExpiry;
  delete obj.twoFASecret; delete obj.refreshToken;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
