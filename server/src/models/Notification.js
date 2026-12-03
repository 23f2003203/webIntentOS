const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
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
      default: null,
    },
    type: {
      type: String,
      enum: [
        'AGENT_STARTED',
        'WORKFLOW_COMPLETED',
        'AGENT_FAILED',
        'APPROVAL_REQUIRED',
        'PAYMENT_SUCCESS',
        'PAYMENT_FAILED',
        'BOOKING_PREPARED',
        'BOOKING_CONFIRMED',
        'INFO',
      ],
      default: 'INFO',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
