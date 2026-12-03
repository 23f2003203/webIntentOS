const Workflow = require('../models/Workflow');
const Approval = require('../models/Approval');
const Execution = require('../models/Execution');
const {
  startIntentWorkflow,
  requestWorkflowSelectionApproval,
  prepareTravelPaymentApproval,
} = require('../orchestration/workflowExecutor');
const { recoverOrResumeWorkflow, cancelWorkflow } = require('../orchestration/recovery');
const { sendSuccess, sendError } = require('../utils/apiResponse');

async function listWorkflows(req, res, next) {
  try {
    const { status } = req.query;
    const filter = { userId: req.user._id };
    if (status && status !== 'All') filter.status = status;

    const workflows = await Workflow.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    return sendSuccess(res, { workflows });
  } catch (err) {
    next(err);
  }
}

async function getWorkflowById(req, res, next) {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!workflow) return sendError(res, 'Workflow not found', 404);

    const approvals = await Approval.find({ workflowId: workflow._id, userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    const executions = await Execution.find({ workflowId: workflow._id, userId: req.user._id })
      .sort({ createdAt: 1 })
      .lean();

    return sendSuccess(res, { workflow, approvals, executions });
  } catch (err) {
    next(err);
  }
}

async function createWorkflow(req, res, next) {
  try {
    const { intent, clarificationContext = {} } = req.body;
    const workflow = await startIntentWorkflow({
      userId: req.user._id,
      rawIntent: intent.trim(),
      clarificationContext,
    });
    return sendSuccess(res, { workflow }, 'Workflow created', 201);
  } catch (err) {
    next(err);
  }
}

async function selectWorkflowOption(req, res, next) {
  try {
    const { type, itemId, options = {} } = req.body;
    const approval = await requestWorkflowSelectionApproval({
      userId: req.user._id,
      workflowId: req.params.id,
      type,
      itemId,
      options,
    });
    return sendSuccess(res, { approval }, 'Approval request created for your selection', 201);
  } catch (err) {
    next(err);
  }
}

async function prepareWorkflowPayment(req, res, next) {
  try {
    const approval = await prepareTravelPaymentApproval({
      userId: req.user._id,
      workflowId: req.params.id,
    });
    return sendSuccess(res, { approval }, 'Payment authorization request prepared', 201);
  } catch (err) {
    next(err);
  }
}

async function resumeWorkflow(req, res, next) {
  try {
    const { clarificationContext = {} } = req.body || {};
    const workflow = await recoverOrResumeWorkflow({
      userId: req.user._id,
      workflowId: req.params.id,
      clarificationContext,
    });
    return sendSuccess(res, { workflow }, 'Workflow resumed');
  } catch (err) {
    next(err);
  }
}

async function cancelWorkflowHandler(req, res, next) {
  try {
    const workflow = await cancelWorkflow({
      userId: req.user._id,
      workflowId: req.params.id,
    });
    return sendSuccess(res, { workflow }, 'Workflow cancelled');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listWorkflows,
  getWorkflowById,
  createWorkflow,
  selectWorkflowOption,
  prepareWorkflowPayment,
  resumeWorkflow,
  cancelWorkflowHandler,
};
