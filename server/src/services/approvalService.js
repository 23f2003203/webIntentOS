const Approval = require('../models/Approval');
const Workflow = require('../models/Workflow');
const User = require('../models/User');
const { getOrCreateWallet } = require('./walletService');
const { recordAudit } = require('./auditService');
const { createNotification } = require('./notificationService');
const { emitToUser } = require('./socketService');

async function expireStaleApprovals(userId) {
  const now = new Date();
  await Approval.updateMany(
    { userId, status: 'Pending', expiresAt: { $lte: now } },
    { $set: { status: 'Expired' } }
  );
}

async function createApprovalRequest({
  userId,
  workflowId,
  category,
  agentName,
  actionType,
  title,
  description,
  exactParameters,
  itemSummary = '',
  providerOrMerchant = 'WebIntentOS Simulated Provider',
  amount = 0,
  riskLevel = 'MEDIUM',
}) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    throw new Error('Workflow not found for approval creation');
  }

  const user = await User.findById(userId).lean();
  const expiryMinutes = user?.settings?.approvalPreferences?.expiryMinutes || 30;
  const wallet = await getOrCreateWallet(userId);

  const approval = await Approval.create({
    userId,
    workflowId,
    workflowVersion: workflow.version,
    category,
    agentName,
    actionType,
    title,
    description,
    exactParameters,
    itemSummary,
    providerOrMerchant,
    amount: Number(amount) || 0,
    currency: 'INR',
    walletBalanceAtRequest: wallet.balance,
    riskLevel,
    status: 'Pending',
    expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
  });

  await recordAudit({
    userId,
    workflowId,
    agent: agentName,
    action: 'APPROVAL_REQUESTED',
    status: 'PENDING',
    description: `Requested user approval for ${actionType}: ${title}`,
    metadata: { approvalId: approval._id, amount: approval.amount, riskLevel },
  });

  await createNotification({
    userId,
    workflowId,
    type: 'APPROVAL_REQUIRED',
    title: 'Approval Required',
    message: `${agentName} is waiting for your approval: ${title}`,
    metadata: { approvalId: approval._id, actionType, amount: approval.amount },
  });

  emitToUser(userId, 'approval:update', approval);
  return approval;
}

async function validateApprovalForExecution(userId, approvalId) {
  await expireStaleApprovals(userId);

  const approval = await Approval.findOne({ _id: approvalId, userId });
  if (!approval) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  if (approval.status === 'Expired' || approval.expiresAt <= new Date()) {
    approval.status = 'Expired';
    await approval.save();
    const err = new Error('This approval request has expired. Please re-initiate the action.');
    err.statusCode = 400;
    throw err;
  }

  if (approval.status !== 'Pending' && approval.status !== 'Approved') {
    const err = new Error(`Approval cannot be executed because its status is ${approval.status}`);
    err.statusCode = 400;
    throw err;
  }

  const workflow = await Workflow.findOne({ _id: approval.workflowId, userId });
  if (!workflow) {
    const err = new Error('Associated workflow not found');
    err.statusCode = 404;
    throw err;
  }

  if (workflow.version !== approval.workflowVersion) {
    approval.status = 'Expired';
    await approval.save();
    const err = new Error(
      'Workflow parameters changed after this approval was issued (version mismatch). Old approval invalidated.'
    );
    err.statusCode = 409;
    throw err;
  }

  return { approval, workflow };
}

module.exports = {
  expireStaleApprovals,
  createApprovalRequest,
  validateApprovalForExecution,
};
