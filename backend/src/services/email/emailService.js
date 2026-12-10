const nodemailer = require('nodemailer');
const logger     = require('../../utils/logger');

let transporter;
const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
    port:   Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
};

const wrap = (content) => `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>body{font-family:Inter,Arial,sans-serif;background:#F3F5F7;margin:0;padding:20px}
.w{max-width:520px;margin:0 auto}
.h{background:linear-gradient(135deg,#142B45,#203B59);padding:28px 32px;border-radius:12px 12px 0 0;text-align:center}
.logo{color:#fff;font-size:22px;font-weight:800}.logo span{color:#16A6A1}
.sub{color:rgba(255,255,255,.65);font-size:11px;margin-top:4px}
.b{background:#fff;padding:32px;border-radius:0 0 12px 12px;border:.5px solid #e3e8ef}
.otp-box{background:#f0fdfa;border:2px solid #16A6A1;border-radius:12px;padding:20px;text-align:center;margin:20px 0}
.otp{font-size:40px;font-weight:800;color:#142B45;letter-spacing:10px;font-family:monospace}
.btn{display:inline-block;background:#16A6A1;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;margin:16px 0}
.warn{background:#FFF7ED;border:1px solid #FDE68A;border-radius:8px;padding:12px 16px;font-size:12px;color:#92400E;margin-top:16px}
.foot{text-align:center;font-size:11px;color:#aab8c8;margin-top:20px}
p{font-size:14px;color:#5a7a94;line-height:1.7}h2{font-size:18px;color:#142B45}
</style></head><body><div class="w">
<div class="h"><div class="logo">M<span>O</span>S</div><div class="sub">Marketing Operating System</div></div>
<div class="b">${content}</div>
<div class="foot">${process.env.COMPANY_NAME||'MOS'} &mdash; This is an automated email. Do not reply.</div>
</div></body></html>`;

const EmailService = {
  async sendOTP(user, otp, purpose = 'login') {
    const label = { login:'Two-Factor Authentication', password_reset:'Password Reset', email_verify:'Email Verification' }[purpose]||'Verification';
    const html  = wrap(`<h2>Your ${label} Code</h2>
      <p>Hello <strong>${user.name}</strong>, use the OTP below to complete your ${label.toLowerCase()}.</p>
      <div class="otp-box"><div class="otp">${otp}</div>
      <div style="font-size:12px;color:#5a7a94;margin-top:8px">Expires in ${process.env.OTP_EXPIRES_MINUTES||10} minutes</div></div>
      <div class="warn">🔒 Never share this OTP. MOS will never ask for it.</div>`);
    return this.send({ to:user.email, subject:`${otp} is your MOS ${label} Code`, html });
  },

  async sendPasswordResetLink(user, resetUrl) {
    const html = wrap(`<h2>Reset Your Password</h2>
      <p>Hello <strong>${user.name}</strong>, click below to reset your MOS password.</p>
      <div style="text-align:center"><a href="${resetUrl}" class="btn">Reset My Password</a></div>
      <p style="font-size:12px;color:#8aaccc">Link: <code>${resetUrl}</code></p>
      <div class="warn">⚠️ Expires in 30 minutes. If you did not request this, ignore this email.</div>`);
    return this.send({ to:user.email, subject:'Reset Your MOS Password', html });
  },

  async sendWelcome(user, tempPassword) {
    const html = wrap(`<h2>Welcome to MOS! 🎉</h2>
      <p>Hello <strong>${user.name}</strong>, your account is ready.</p>
      <div class="otp-box" style="background:#EFF6FF;border-color:#3b82f6">
        <p style="margin:4px 0"><strong>Email:</strong> ${user.email}</p>
        <p style="margin:4px 0"><strong>Password:</strong> <code>${tempPassword}</code></p>
      </div>
      <p>Please login and <strong>change your password immediately</strong>.</p>
      <div class="warn">Role: <strong>${user.role?.replace(/_/g,' ')}</strong></div>`);
    return this.send({ to:user.email, subject:'Welcome to MOS — Your Account is Ready', html });
  },

  async sendLeadNotification(adminEmail, lead) {
    const rows = [['Lead ID',lead.leadId],['Name',lead.customerName],['Company',lead.companyName||'—'],['Mobile',lead.mobile||'—'],['Source',lead.source?.replace(/_/g,' ')]]
      .map(([k,v])=>`<tr><td style="padding:7px 10px;background:#f9fafb;color:#5a7a94;width:40%;border-bottom:.5px solid #e3e8ef">${k}</td><td style="padding:7px 10px;color:#283441;border-bottom:.5px solid #e3e8ef"><strong>${v}</strong></td></tr>`).join('');
    const html = wrap(`<h2>New Lead Received! 🎯</h2>
      <p>A new enquiry has been captured.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px">${rows}</table>
      <div style="text-align:center;margin-top:20px"><a href="${process.env.CLIENT_URL||'http://localhost:5173'}/leads" class="btn">View in MOS</a></div>`);
    return this.send({ to:adminEmail, subject:`New Lead: ${lead.customerName} — MOS`, html });
  },

  async send({ to, subject, html }) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      logger.warn(`[EMAIL SIMULATED] ${subject} → ${to}`);
      return { simulated:true };
    }
    try {
      const info = await getTransporter().sendMail({ from: process.env.MAIL_FROM||`MOS <${process.env.SMTP_USER}>`, to, subject, html });
      logger.info(`Email sent: ${subject} → ${to}`);
      return info;
    } catch(err) {
      logger.error(`Email failed: ${err.message}`);
      throw err;
    }
  },
};

module.exports = EmailService;
