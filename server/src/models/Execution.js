const mongoose = require('mongoose');

const executionSchema = new mongoose.Schema(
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
    agentName: {
      type: String,
      required: true,
      index: true,
    },
    action: { type: String, required: true },
    input: { type: mongoose.Schema.Types.Mixed, default: {} },
    output: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['RUNNING', 'COMPLETED', 'FAILED', 'AWAITING_APPROVAL'],
      default: 'RUNNING',
    },
    durationMs: { type: Number, default: 0 },
    error: { type: String, default: '' },
  },
  { timestamps: true }
);

executionSchema.index({ userId: 1, agentName: 1, createdAt: -1 });

module.exports = mongoose.model('Execution', executionSchema);
