const mongoose = require('mongoose');

const approvalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workflow',
      required: true,
      index: true,
    },
    workflowVersion: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      enum: ['IMPORTANT_DECISION', 'CONSEQUENTIAL_ACTION'],
      required: true,
    },
    agentName: { type: String, required: true },
    actionType: {
      type: String,
      enum: [
        'ADD_TO_CART',
        'SELECT_FLIGHT',
        'SELECT_HOTEL',
        'PLACE_ORDER',
        'BOOK_FLIGHT',
        'BOOK_HOTEL',
        'EXECUTE_PAYMENT',
        'CANCEL_ORDER',
        'CANCEL_BOOKING',
      ],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    exactParameters: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    itemSummary: { type: String, default: '' },
    providerOrMerchant: { type: String, default: 'WebIntentOS Simulated Provider' },
    amount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    walletBalanceAtRequest: { type: Number, default: 0 },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Expired', 'Executed', 'Failed'],
      default: 'Pending',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    decidedAt: { type: Date, default: null },
    executedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    executionResult: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

approvalSchema.index({ userId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Approval', approvalSchema);
