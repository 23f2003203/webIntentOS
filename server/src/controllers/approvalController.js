const Approval = require('../models/Approval');
const Workflow = require('../models/Workflow');
const { expireStaleApprovals } = require('../services/approvalService');
const { executeApprovedAction, rejectApproval } = require('../orchestration/workflowExecutor');
const { getOrCreateWallet } = require('../services/walletService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

async function listApprovals(req, res, next) {
  try {
    await expireStaleApprovals(req.user._id);
    const { status } = req.query;
    const filter = { userId: req.user._id };
    if (status && status !== 'All') filter.status = status;

    const approvals = await Approval.find(filter)
      .populate('workflowId', 'name category status originalIntent')
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();
    const wallet = await getOrCreateWallet(req.user._id);

    return sendSuccess(res, { approvals, walletBalance: wallet.balance });
  } catch (err) {
    next(err);
  }
}

async function getPendingApprovals(req, res, next) {
  try {
    await expireStaleApprovals(req.user._id);
    const approvals = await Approval.find({ userId: req.user._id, status: 'Pending' })
      .populate('workflowId', 'name category status originalIntent')
      .sort({ createdAt: -1 })
      .lean();
    const wallet = await getOrCreateWallet(req.user._id);
    return sendSuccess(res, { approvals, walletBalance: wallet.balance });
  } catch (err) {
    next(err);
  }
}

async function getApprovalById(req, res, next) {
  try {
    await expireStaleApprovals(req.user._id);
    const approval = await Approval.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('workflowId', 'name category status originalIntent')
      .lean();
    if (!approval) return sendError(res, 'Approval not found', 404);
    return sendSuccess(res, { approval });
  } catch (err) {
    next(err);
  }
}

async function approveAction(req, res, next) {
  try {
    const result = await executeApprovedAction({
      userId: req.user._id,
      approvalId: req.params.id,
    });
    return sendSuccess(res, result, 'Action approved, executed, and verified');
  } catch (err) {
    next(err);
  }
}

async function rejectAction(req, res, next) {
  try {
    const { reason } = req.body || {};
    const result = await rejectApproval({
      userId: req.user._id,
      approvalId: req.params.id,
      reason: reason || 'Rejected by user',
    });
    return sendSuccess(res, result, 'Approval rejected');
  } catch (err) {
    next(err);
  }
}

async function modifyApproval(req, res, next) {
  try {
    await expireStaleApprovals(req.user._id);
    const approval = await Approval.findOne({ _id: req.params.id, userId: req.user._id });
    if (!approval) return sendError(res, 'Approval not found', 404);
    if (approval.status !== 'Pending') {
      return sendError(res, `Cannot modify approval in ${approval.status} status`, 400);
    }

    const { quantity, passengers, nights, guests } = req.body;
    const params = { ...(approval.exactParameters || {}) };

    if (approval.actionType === 'ADD_TO_CART' && quantity) {
      params.quantity = Number(quantity);
      approval.amount = Number(params.unitPrice || 0) * Number(quantity);
      approval.description = `Confirm adding ${quantity}x ${approval.itemSummary} (₹${approval.amount.toLocaleString('en-IN')}) to your shopping cart.`;
    } else if (approval.actionType === 'SELECT_FLIGHT' && passengers) {
      params.passengers = Number(passengers);
      params.totalFlightCost = Number(params.unitPrice || 0) * Number(passengers);
      approval.amount = params.totalFlightCost;
      approval.itemSummary = `${params.airline} ${params.flightNumber} • ${passengers} pax`;
    } else if (approval.actionType === 'SELECT_HOTEL' && (nights || guests)) {
      if (nights) params.nights = Number(nights);
      if (guests) params.guests = Number(guests);
      params.totalHotelCost = Number(params.nightRate || 0) * Number(params.nights || 1);
      approval.amount = params.totalHotelCost;
      approval.itemSummary = `${params.hotelName} • ${params.nights} nights • ${params.roomType}`;
    } else {
      return sendError(res, 'No modifiable parameters applicable for this approval type', 400);
    }

    approval.exactParameters = params;
    // Also bump workflow version & re-bind approval to current version so stale prior payloads cannot replay
    const wf = await Workflow.findByIdAndUpdate(
      approval.workflowId,
      { $inc: { version: 1 } },
      { new: true }
    );
    if (wf) {
      approval.workflowVersion = wf.version;
    }

    await approval.save();
    return sendSuccess(res, { approval }, 'Approval parameters updated cleanly');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listApprovals,
  getPendingApprovals,
  getApprovalById,
  approveAction,
  rejectAction,
  modifyApproval,
};
