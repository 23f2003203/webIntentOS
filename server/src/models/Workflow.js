const mongoose = require('mongoose');

const workflowStepSchema = new mongoose.Schema(
  {
    stepId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    agent: { type: String, default: 'Supervisor' },
    status: {
      type: String,
      enum: ['Pending', 'Running', 'Completed', 'Awaiting Approval', 'Failed', 'Skipped'],
      default: 'Pending',
    },
    timestamp: { type: Date, default: Date.now },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: '' },
  },
  { _id: false }
);

const workflowSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    originalIntent: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'Shopping',
        'Flight Booking',
        'Hotel Booking',
        'Travel Planning',
        'Payments',
        'Transaction Checking',
        'Order Tracking',
        'Multi-Agent Tasks',
        'General Assistance',
      ],
      default: 'General Assistance',
    },
    parsedIntent: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    selectedAgents: [{ type: String }],
    status: {
      type: String,
      enum: [
        'Created',
        'Planning',
        'Running',
        'Awaiting Approval',
        'Completed',
        'Failed',
        'Cancelled',
        'Paused',
      ],
      default: 'Created',
      index: true,
    },
    currentStep: { type: String, default: 'Intent Received' },
    steps: [workflowStepSchema],
    agentResults: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    selections: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    clarificationQuestion: { type: String, default: '' },
    missingFields: [{ type: String }],
    aiProviderInfo: {
      provider: { type: String, default: 'deterministic' },
      model: { type: String, default: 'demo-parser' },
      mode: { type: String, default: 'deterministic_demo' },
      message: { type: String, default: '' },
    },
    version: { type: Number, default: 1 },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    finalResult: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: '' },
  },
  { timestamps: true }
);

workflowSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Workflow', workflowSchema);
