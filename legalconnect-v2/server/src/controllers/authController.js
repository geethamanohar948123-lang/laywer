const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LawyerProfile = require('../models/LawyerProfile');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { appendAuditEvent } = require('../services/auditService');
const { triggerBackgroundSync } = require('../services/supabaseSyncService');

function getRefreshSecret() {
  return process.env.JWT_REFRESH_SECRET || 'legalconnect_v2_super_secret_refresh_key_change_me';
}

function issueTokens(user) {
  const accessToken = jwt.sign(
    {
      userId: user._id,
      role: user.role,
      sessionVersion: user.sessionVersion,
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );

  const refreshToken = jwt.sign(
    {
      userId: user._id,
      sessionVersion: user.sessionVersion,
    },
    getRefreshSecret(),
    { expiresIn: '90d' }
  );

  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    city: user.city,
    preferredLanguage: user.preferredLanguage,
    stationName: user.stationName,
    badgeNumber: user.badgeNumber,
  };
}

async function register(req, res) {
  try {
    const {
      name,
      email,
      password,
      role = 'Client',
      city = 'Bengaluru',
      phone = '',
      preferredLanguage = 'en',
      barEnrolmentNumber,
      barEnrolmentYear,
      practiceCategories,
      languages,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email, and password are required' });
    }
    const allowedRoles = ['Client', 'Lawyer', 'Police_IO'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role selected' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      city,
      phone,
      preferredLanguage,
    });

    if (role === 'Lawyer') {
      await LawyerProfile.create({
        userId: user._id,
        barEnrolmentNumber: barEnrolmentNumber || `BAR/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
        barEnrolmentYear: Number(barEnrolmentYear) || new Date().getFullYear(),
        practiceCategories: Array.isArray(practiceCategories) && practiceCategories.length > 0 ? practiceCategories : ['Criminal Defense'],
        city,
        languages: Array.isArray(languages) && languages.length > 0 ? languages : ['English'],
      });
    }

    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokens = [refreshToken];
    await user.save();

    await appendAuditEvent({
      actorUserId: user._id,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user._id,
    });
    triggerBackgroundSync();

    res.status(201).json({ accessToken, refreshToken, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const ok = await bcrypt.compare(password || '', user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
    await user.save();

    await appendAuditEvent({
      actorUserId: user._id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id,
    });

    res.json({ accessToken, refreshToken, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }
    const decoded = jwt.verify(refreshToken, getRefreshSecret());
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive || decoded.sessionVersion !== user.sessionVersion) {
      return res.status(401).json({ error: 'Invalid refresh session' });
    }

    // Refresh token rotation
    if (!user.refreshTokens.includes(refreshToken)) {
      user.sessionVersion += 1;
      user.refreshTokens = [];
      await user.save();
      return res.status(401).json({ error: 'Refresh token reuse detected. Session suspended.' });
    }

    const nextTokens = issueTokens(user);
    user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
    user.refreshTokens.push(nextTokens.refreshToken);
    await user.save();

    res.json({
      accessToken: nextTokens.accessToken,
      refreshToken: nextTokens.refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
}

async function logout(req, res) {
  try {
    const { refreshToken } = req.body || {};
    const user = await User.findById(req.user._id);
    if (user && refreshToken) {
      user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
      await user.save();
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function me(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

/**
 * Demo Role Switcher endpoint: issues genuine JWT + refresh token for seeded demo personas
 * so all RBAC & IDOR protections remain strictly enforced.
 */
async function demoSwitch(req, res) {
  try {
    const { personaEmail } = req.body;
    const allowedDemoEmails = [
      'client@legalconnect.in',
      'advocate.a@legalconnect.in',
      'advocate.b@legalconnect.in',
      'io.police@legalconnect.in',
    ];
    if (!allowedDemoEmails.includes(personaEmail)) {
      return res.status(400).json({ error: 'Unknown demo persona' });
    }
    const user = await User.findOne({ email: personaEmail });
    if (!user) {
      return res.status(404).json({ error: 'Demo persona not seeded' });
    }

    const { accessToken, refreshToken } = issueTokens(user);
    user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
    await user.save();

    res.json({ accessToken, refreshToken, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function forgotPassword(req, res) {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'No account found with that email' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.resetOtpHash = otpHash;
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    let emailSent = false;
    // Optional SMTP delivery if configured
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: user.email,
          subject: 'Vakilsab Password Reset OTP',
          text: `Your Vakilsab password reset OTP is ${otp}. It expires in 10 minutes.`,
        });
        emailSent = true;
      } catch (mailErr) {
        console.warn('[Auth] SMTP send failed, falling back to demo OTP response:', mailErr.message);
      }
    }

    await appendAuditEvent({
      actorUserId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_RESET_OTP_ISSUED',
      resourceType: 'User',
      resourceId: user._id,
      details: { emailSent },
    });

    res.json({
      ok: true,
      emailSent,
      message: emailSent
        ? 'A 6-digit OTP has been sent to your email.'
        : 'OTP generated (SMTP not configured — use the demo OTP shown below).',
      ...(emailSent ? {} : { devOtp: otp }),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function resetPassword(req, res) {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const { otp, newPassword, confirmPassword } = req.body;

    if (!email || !otp || !newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'Email, OTP, new password, and confirm password are required' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirm password do not match' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ email });
    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({ error: 'No active password reset request for this email' });
    }
    if (new Date() > user.resetOtpExpires) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
    if (otpHash !== user.resetOtpHash) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.sessionVersion += 1;
    user.refreshTokens = [];
    await user.save();

    await appendAuditEvent({
      actorUserId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_RESET_COMPLETED',
      resourceType: 'User',
      resourceId: user._id,
    });
    triggerBackgroundSync();

    res.json({ ok: true, message: 'Password updated successfully. Please sign in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { register, login, refresh, logout, me, demoSwitch, forgotPassword, resetPassword };
