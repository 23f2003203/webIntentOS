const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    isDemoAccount: {
      type: Boolean,
      default: false,
    },
    settings: {
      aiProvider: {
        type: String,
        enum: ['groq', 'grok', 'openai'],
        default: 'groq',
      },
      aiModel: {
        type: String,
        default: 'openai/gpt-oss-120b',
      },
      agentPreferences: {
        parallelExecution: { type: Boolean, default: true },
        verbosity: { type: String, enum: ['concise', 'detailed'], default: 'detailed' },
      },
      approvalPreferences: {
        expiryMinutes: { type: Number, default: 30, min: 5, max: 1440 },
        // Note: Mandatory confirmation for consequential payments/bookings cannot be disabled
        requireSelectionConfirm: { type: Boolean, default: true },
        requirePaymentConfirm: { type: Boolean, default: true, immutable: true },
      },
      walletDemoLimit: {
        type: Number,
        default: 200000,
        min: 1000,
        max: 1000000,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
