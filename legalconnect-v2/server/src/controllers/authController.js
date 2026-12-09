const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LawyerProfile = require('../models/LawyerProfile');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { appendAuditEvent } = require('../services/auditService');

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
    { expiresIn: '2h' }
  );

  const refreshToken = jwt.sign(
    {
      userId: user._id,
      sessionVersion: user.sessionVersion,
    },
    getRefreshSecret(),
    { expiresIn: '7d' }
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

module.exports = { register, login, refresh, logout, me, demoSwitch };
