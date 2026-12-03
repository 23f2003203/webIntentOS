const Workflow = require('../models/Workflow');
const Approval = require('../models/Approval');
const { compiledWorkflowGraph } = require('./graph');
const { prepareTravelPaymentApproval } = require('./workflowExecutor');
const { recordAudit } = require('../services/auditService');
const { emitToUser } = require('../services/socketService');
const User = require('../models/User');

async function recoverOrResumeWorkflow({ userId, workflowId, clarificationContext = {} }) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.statusCode = 404;
    throw err;
  }

  if (workflow.status === 'Completed' || workflow.status === 'Cancelled') {
    return workflow;
  }

  // If travel selections exist and payment failed or is needed, safely re-prepare payment approval without repeating searches
  if ((workflow.selections?.flight || workflow.selections?.hotel) && !workflow.finalResult?.transactionId) {
    const approval = await prepareTravelPaymentApproval({ userId, workflowId });
    await recordAudit({
      userId,
      workflowId,
      agent: 'Supervisor',
      action: 'WORKFLOW_SAFELY_RESUMED',
      status: 'INFO',
      description: 'Re-prepared payment authorization without duplicating earlier steps',
      metadata: { approvalId: approval._id },
    });
    return Workflow.findById(workflow._id).lean();
  }

  // Otherwise re-run orchestration from checkpoint with updated clarification context
  const user = await User.findById(userId).lean();
  workflow.version += 1;
  await workflow.save();

  await compiledWorkflowGraph.invoke(
    {
      workflowId: workflow._id.toString(),
      userId: userId.toString(),
      rawIntent: workflow.originalIntent,
      userSettings: user?.settings || {},
      clarificationContext,
    },
    { configurable: { thread_id: `${workflow._id.toString()}_resume_${workflow.version}` } }
  );

  return Workflow.findById(workflow._id).lean();
}

async function cancelWorkflow({ userId, workflowId }) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.statusCode = 404;
    throw err;
  }

  workflow.status = 'Cancelled';
  workflow.currentStep = 'Cancelled';
  await workflow.save();

  await Approval.updateMany(
    { userId, workflowId, status: 'Pending' },
    { $set: { status: 'Expired', rejectionReason: 'Workflow cancelled by user' } }
  );

  await recordAudit({
    userId,
    workflowId,
    agent: 'Supervisor',
    action: 'WORKFLOW_CANCELLED',
    status: 'INFO',
    description: 'Workflow cancelled by user; pending approvals invalidated',
  });

  emitToUser(userId, 'workflow:update', workflow);
  return workflow;
}

module.exports = {
  recoverOrResumeWorkflow,
  cancelWorkflow,
};
