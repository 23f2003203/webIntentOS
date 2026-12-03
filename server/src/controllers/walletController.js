const WalletTransaction = require('../models/WalletTransaction');
const { getWalletSummary, creditWallet } = require('../services/walletService');
const { createApprovalRequest } = require('../services/approvalService');
const Workflow = require('../models/Workflow');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { generateIdempotencyKey } = require('../utils/idempotency');

async function getWallet(req, res, next) {
  try {
    const summary = await getWalletSummary(req.user._id);
    return sendSuccess(res, summary);
  } catch (err) {
    next(err);
  }
}

async function topupWallet(req, res, next) {
  try {
    const { amount, description, idempotencyKey } = req.body;
    const maxLimit = req.user?.settings?.walletDemoLimit || 200000;
    if (Number(amount) > maxLimit) {
      return sendError(res, `Demo top-up exceeds configured demo limit of ₹${maxLimit.toLocaleString('en-IN')}`, 400);
    }

    const result = await creditWallet({
      userId: req.user._id,
      amount: Number(amount),
      description: description || 'Demo Wallet Top-Up',
      agentName: 'Wallet Service',
      idempotencyKey: idempotencyKey || generateIdempotencyKey('topup'),
      metadata: { source: 'user_demo_topup' },
    });

    return sendSuccess(res, result, `Added ₹${Number(amount).toLocaleString('en-IN')} to Demo Wallet`);
  } catch (err) {
    next(err);
  }
}

async function listTransactions(req, res, next) {
  try {
    const { search, type, status } = req.query;
    const filter = { userId: req.user._id };

    if (type && type !== 'ALL') filter.type = type;
    if (status && status !== 'ALL') filter.status = status;
    if (search) {
      filter.$or = [
        { transactionId: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { referenceId: new RegExp(search, 'i') },
        { agentName: new RegExp(search, 'i') },
      ];
    }

    const transactions = await WalletTransaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return sendSuccess(res, { transactions });
  } catch (err) {
    next(err);
  }
}

async function preparePayment(req, res, next) {
  try {
    const { workflowId, amount, title, description, itemSummary, exactParameters } = req.body;
    let wfId = workflowId;
    if (!wfId) {
      const wf = await Workflow.create({
        userId: req.user._id,
        name: `Payment: ${title || 'Simulated Payment'}`,
        originalIntent: description || title || 'Simulated Payment',
        category: 'Payments',
        selectedAgents: ['Payment Agent'],
        status: 'Awaiting Approval',
        currentStep: 'Payment Authorization',
      });
      wfId = wf._id;
    }

    const approval = await createApprovalRequest({
      userId: req.user._id,
      workflowId: wfId,
      category: 'CONSEQUENTIAL_ACTION',
      agentName: 'Payment Agent',
      actionType: 'EXECUTE_PAYMENT',
      title: title || `Authorize Simulated Payment of ₹${Number(amount).toLocaleString('en-IN')}`,
      description: description || 'Simulated payment authorization request',
      exactParameters: exactParameters || { totalAmount: Number(amount), paymentType: 'DIRECT_PAYMENT' },
      itemSummary: itemSummary || title || 'Simulated Payment',
      amount: Number(amount),
      riskLevel: 'HIGH',
    });

    return sendSuccess(res, { approval }, 'Payment prepared and awaiting explicit approval', 201);
  } catch (err) {
    next(err);
  }
}

async function getTransactionById(req, res, next) {
  try {
    const tx = await WalletTransaction.findOne({
      userId: req.user._id,
      $or: [{ transactionId: req.params.id }, ...(req.params.id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: req.params.id }] : [])],
    }).lean();
    if (!tx) return sendError(res, 'Transaction not found', 404);
    return sendSuccess(res, { transaction: tx });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getWallet,
  topupWallet,
  listTransactions,
  preparePayment,
  getTransactionById,
};
