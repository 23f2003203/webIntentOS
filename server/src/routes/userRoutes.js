const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Approval = require('../models/Approval');
const WalletTransaction = require('../models/WalletTransaction');
const AuditLog = require('../models/AuditLog');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const { getOrCreateWallet } = require('../services/walletService');
const { getAgentRosterForUser } = require('../agents/agentCatalog');
const { getProviderStatus } = require('../ai/llmProvider');
const { expireStaleApprovals } = require('../services/approvalService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();
router.use(authMiddleware);

router.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user._id;
    await expireStaleApprovals(userId);

    const [
      totalTasks,
      completedTasks,
      activeWorkflows,
      pendingApprovals,
      wallet,
      totalTransactions,
      agentRoster,
      recentWorkflows,
      recentPayments,
      recentApprovals,
      recentBookings,
      recentOrders,
    ] = await Promise.all([
      Workflow.countDocuments({ userId }),
      Workflow.countDocuments({ userId, status: 'Completed' }),
      Workflow.countDocuments({ userId, status: { $in: ['Created', 'Planning', 'Running', 'Awaiting Approval', 'Paused'] } }),
      Approval.countDocuments({ userId, status: 'Pending' }),
      getOrCreateWallet(userId),
      WalletTransaction.countDocuments({ userId }),
      getAgentRosterForUser(userId),
      Workflow.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      WalletTransaction.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      Approval.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      Booking.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      Order.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    return sendSuccess(res, {
      stats: {
        totalTasks,
        completedTasks,
        activeWorkflows,
        pendingApprovals,
        walletBalance: wallet.balance,
        totalTransactions,
      },
      agentRoster,
      recentActivity: {
        workflows: recentWorkflows,
        payments: recentPayments,
        approvals: recentApprovals,
        bookings: recentBookings,
        orders: recentOrders,
      },
      aiStatus: getProviderStatus(req.user?.settings?.aiProvider),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/ai-status', (req, res) => {
  const status = getProviderStatus(req.user?.settings?.aiProvider);
  return sendSuccess(res, status);
});

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  avatar: z.string().max(300).optional(),
});

router.patch('/profile', validateBody(profileSchema), async (req, res, next) => {
  try {
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name: req.body.name.trim(), ...(req.body.avatar !== undefined ? { avatar: req.body.avatar } : {}) } },
      { new: true }
    ).lean();
    return sendSuccess(res, { user: updated }, 'Profile updated');
  } catch (err) {
    next(err);
  }
});

const settingsSchema = z.object({
  aiProvider: z.enum(['groq', 'grok', 'openai']).optional(),
  aiModel: z.string().max(80).optional(),
  agentPreferences: z
    .object({
      parallelExecution: z.boolean().optional(),
      verbosity: z.enum(['concise', 'detailed']).optional(),
    })
    .optional(),
  approvalPreferences: z
    .object({
      expiryMinutes: z.number().min(5).max(1440).optional(),
      requireSelectionConfirm: z.boolean().optional(),
    })
    .optional(),
  walletDemoLimit: z.number().min(1000).max(1000000).optional(),
});

router.patch('/settings', validateBody(settingsSchema), async (req, res, next) => {
  try {
    const current = await User.findById(req.user._id);
    if (!current) return sendError(res, 'User not found', 404);

    if (req.body.aiProvider) current.settings.aiProvider = req.body.aiProvider;
    if (req.body.aiModel !== undefined) current.settings.aiModel = req.body.aiModel;
    if (req.body.agentPreferences) {
      current.settings.agentPreferences = {
        ...current.settings.agentPreferences,
        ...req.body.agentPreferences,
      };
    }
    if (req.body.approvalPreferences) {
      current.settings.approvalPreferences = {
        ...current.settings.approvalPreferences,
        ...req.body.approvalPreferences,
        // Security invariant: never allow disabling mandatory payment/booking confirmation
        requirePaymentConfirm: true,
      };
    }
    if (req.body.walletDemoLimit) current.settings.walletDemoLimit = req.body.walletDemoLimit;

    await current.save();
    return sendSuccess(res, { settings: current.settings }, 'Settings saved');
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req, res, next) => {
  try {
    const { search, agent, status, fromDate, toDate } = req.query;
    const filter = { userId: req.user._id };

    if (agent && agent !== 'ALL') filter.agent = agent;
    if (status && status !== 'ALL') filter.status = status;
    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (search) {
      filter.$or = [
        { action: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { agent: new RegExp(search, 'i') },
      ];
    }

    const logs = await AuditLog.find(filter)
      .populate('workflowId', 'name category status')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return sendSuccess(res, { logs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
