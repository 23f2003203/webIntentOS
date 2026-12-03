const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { getOrCreateWallet } = require('../services/walletService');
const { recordAudit } = require('../services/auditService');
const { seedDemoUser } = require('../seed/seedDemoUser');

function signToken(userId) {
  return jwt.sign({ userId: userId.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    isDemoAccount: Boolean(user.isDemoAccount),
    settings: user.settings,
    createdAt: user.createdAt,
  };
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return sendError(res, 'An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const wallet = await getOrCreateWallet(user._id);
    await recordAudit({
      userId: user._id,
      agent: 'Auth Service',
      action: 'USER_REGISTERED',
      status: 'SUCCESS',
      description: `Registered account for ${normalizedEmail}`,
      ipAddress: req.ip,
    });

    const token = signToken(user._id);
    return sendSuccess(
      res,
      { token, user: sanitizeUser(user), wallet },
      'Account created successfully',
      201
    );
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const wallet = await getOrCreateWallet(user._id);
    await recordAudit({
      userId: user._id,
      agent: 'Auth Service',
      action: 'USER_LOGGED_IN',
      status: 'SUCCESS',
      description: 'User logged in with email & password',
      ipAddress: req.ip,
    });

    const token = signToken(user._id);
    return sendSuccess(res, { token, user: sanitizeUser(user), wallet }, 'Logged in successfully');
  } catch (err) {
    next(err);
  }
}

async function demoLogin(req, res, next) {
  try {
    const user = await seedDemoUser();
    const wallet = await getOrCreateWallet(user._id);

    await recordAudit({
      userId: user._id,
      agent: 'Auth Service',
      action: 'DEMO_USER_LOGGED_IN',
      status: 'SUCCESS',
      description: 'Signed in using Hackathon Demo Account',
      ipAddress: req.ip,
    });

    const token = signToken(user._id);
    return sendSuccess(res, { token, user: sanitizeUser(user), wallet }, 'Signed in to Demo Account');
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const wallet = await getOrCreateWallet(req.user._id);
    return sendSuccess(res, { user: sanitizeUser(req.user), wallet });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, demoLogin, getMe };
