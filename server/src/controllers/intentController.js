const Workflow = require('../models/Workflow');
const { startIntentWorkflow } = require('../orchestration/workflowExecutor');
const { sendSuccess } = require('../utils/apiResponse');

async function submitIntent(req, res, next) {
  try {
    const { intent, clarificationContext = {} } = req.body;
    const workflow = await startIntentWorkflow({
      userId: req.user._id,
      rawIntent: intent.trim(),
      clarificationContext,
    });
    return sendSuccess(res, { workflow }, 'Intent processed by Supervisor', 201);
  } catch (err) {
    next(err);
  }
}

async function listIntents(req, res, next) {
  try {
    const workflows = await Workflow.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return sendSuccess(res, { intents: workflows });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitIntent, listIntents };
