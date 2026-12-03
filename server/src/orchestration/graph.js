const { StateGraph, START, END, MemorySaver } = require('@langchain/langgraph');
const { WorkflowStateAnnotation } = require('./workflowState');
const Workflow = require('../models/Workflow');
const { parseIntent } = require('../ai/intentParser');
const { buildWorkflowPlan } = require('../ai/workflowPlanner');
const { generateAgentRecommendation } = require('../ai/responseFormatter');
const { coordinateAgents } = require('../agents/supervisorAgent');
const { emitToUser } = require('../services/socketService');
const { createNotification } = require('../services/notificationService');
const { recordAudit } = require('../services/auditService');

const checkpointer = new MemorySaver();

function updateStepStatus(steps, stepId, status, result = null, error = '') {
  return steps.map((s) =>
    s.stepId === stepId
      ? { ...s, status, timestamp: new Date(), result: result ?? s.result, error: error || s.error }
      : s
  );
}

async function syncWorkflow(workflowId, userId, patch) {
  const wf = await Workflow.findOneAndUpdate({ _id: workflowId, userId }, { $set: patch }, { new: true });
  if (wf) {
    emitToUser(userId, 'workflow:update', wf);
  }
  return wf;
}

async function parseIntentNode(state) {
  const { workflowId, userId, rawIntent, userSettings, clarificationContext } = state;

  const wf = await Workflow.findById(workflowId);
  const { parsed, aiMeta } = await parseIntent(rawIntent, userSettings, clarificationContext);

  const plan = buildWorkflowPlan(parsed);
  let steps = plan.steps.map((s) => ({
    ...s,
    status: 'Pending',
    timestamp: new Date(),
  }));

  steps = updateStepStatus(steps, 'intent_received', 'Completed', { rawIntent });
  steps = updateStepStatus(steps, 'intent_parsed', 'Completed', {
    category: parsed.category,
    constraints: parsed.constraints,
    budget: parsed.budget,
  });

  const needsClarification = Boolean(parsed.missingInfo && parsed.missingInfo.length > 0 && parsed.clarificationQuestion);

  await syncWorkflow(workflowId, userId, {
    name: plan.workflowName,
    category: parsed.category,
    parsedIntent: parsed,
    selectedAgents: plan.selectedAgents,
    aiProviderInfo: aiMeta,
    steps,
    missingFields: parsed.missingInfo || [],
    clarificationQuestion: parsed.clarificationQuestion || '',
    status: needsClarification ? 'Paused' : 'Planning',
    currentStep: needsClarification ? 'Clarification Required' : 'Supervisor Planning',
  });

  return {
    parsedIntent: parsed,
    aiMeta,
    selectedAgents: plan.selectedAgents,
    needsClarification,
    status: needsClarification ? 'Paused' : 'Planning',
  };
}

async function planAndDelegateNode(state) {
  const { workflowId, userId, parsedIntent, selectedAgents } = state;
  const wf = await Workflow.findById(workflowId);
  let steps = updateStepStatus(wf.steps, 'supervisor_planning', 'Completed', {
    delegatedTo: selectedAgents,
  });

  // Mark agent search steps as Running
  if (selectedAgents.includes('Shopping Agent')) {
    steps = updateStepStatus(steps, 'shopping_search', 'Running');
  }
  if (selectedAgents.includes('Flight Agent')) {
    steps = updateStepStatus(steps, 'flight_search', 'Running');
  }
  if (selectedAgents.includes('Hotel Agent')) {
    steps = updateStepStatus(steps, 'hotel_search', 'Running');
  }
  if (selectedAgents.includes('Payment Agent') && parsedIntent.category === 'Transaction Checking') {
    steps = updateStepStatus(steps, 'payment_check', 'Running');
  }

  await syncWorkflow(workflowId, userId, {
    steps,
    status: 'Running',
    currentStep: 'Agents Executing',
  });

  await createNotification({
    userId,
    workflowId,
    type: 'AGENT_STARTED',
    title: 'Agents Activated',
    message: `${selectedAgents.join(', ')} started working on "${parsedIntent.objective.slice(0, 60)}"`,
  });

  return { status: 'Running' };
}

async function executeReadOnlyAgentsNode(state) {
  const { workflowId, userId, parsedIntent, selectedAgents, userSettings } = state;
  const agentResults = await coordinateAgents({
    userId,
    workflowId,
    parsedIntent,
    selectedAgents,
  });

  const aiRecommendation = await generateAgentRecommendation({
    parsedIntent,
    agentResults,
    userSettings,
  });
  if (aiRecommendation) {
    agentResults._aiRecommendation = aiRecommendation;
  }

  const wf = await Workflow.findById(workflowId);
  let steps = [...wf.steps];

  if (agentResults['Shopping Agent']) {
    const r = agentResults['Shopping Agent'];
    steps = updateStepStatus(
      steps,
      'shopping_search',
      r.status === 'FAILED' ? 'Failed' : 'Completed',
      { count: r.result?.products?.length ?? r.result?.orders?.length ?? 0 },
      r.errors?.[0] || ''
    );
  }
  if (agentResults['Flight Agent']) {
    const r = agentResults['Flight Agent'];
    steps = updateStepStatus(
      steps,
      'flight_search',
      r.status === 'FAILED' ? 'Failed' : 'Completed',
      { count: r.result?.flights?.length ?? r.result?.bookings?.length ?? 0 },
      r.errors?.[0] || ''
    );
  }
  if (agentResults['Hotel Agent']) {
    const r = agentResults['Hotel Agent'];
    steps = updateStepStatus(
      steps,
      'hotel_search',
      r.status === 'FAILED' ? 'Failed' : 'Completed',
      { count: r.result?.hotels?.length ?? 0 },
      r.errors?.[0] || ''
    );
  }
  if (agentResults['Payment Agent'] && parsedIntent.category === 'Transaction Checking') {
    const r = agentResults['Payment Agent'];
    steps = updateStepStatus(
      steps,
      'payment_check',
      r.status === 'FAILED' ? 'Failed' : 'Completed',
      { balance: r.result?.walletBalance }
    );
  }

  // Check if read-only workflow completes immediately (e.g. Transaction Checking, Order Tracking, General Assistance)
  const isImmediateReadOnly =
    parsedIntent.category === 'Transaction Checking' ||
    parsedIntent.category === 'Order Tracking' ||
    parsedIntent.category === 'General Assistance';

  if (isImmediateReadOnly) {
    steps = updateStepStatus(steps, 'completed', 'Completed', { summary: 'Read-only check verified' });
    await syncWorkflow(workflowId, userId, {
      steps,
      agentResults,
      status: 'Completed',
      currentStep: 'Completed',
      completedAt: new Date(),
      finalResult: {
        summary: `Completed ${parsedIntent.category} request`,
        agentResults,
      },
    });

    await createNotification({
      userId,
      workflowId,
      type: 'WORKFLOW_COMPLETED',
      title: 'Workflow Completed',
      message: `${parsedIntent.category} completed successfully.`,
    });

    return { agentResults, status: 'Completed' };
  }

  // Otherwise present options & wait for user selection/approval
  steps = updateStepStatus(steps, 'options_presented', 'Completed', {
    message: 'Options ready for user selection and approval',
  });
  steps = updateStepStatus(steps, 'user_approval', 'Awaiting Approval');

  await syncWorkflow(workflowId, userId, {
    steps,
    agentResults,
    status: 'Awaiting Approval',
    currentStep: 'User Approval',
  });

  await recordAudit({
    userId,
    workflowId,
    agent: 'Supervisor',
    action: 'WORKFLOW_AWAITING_USER_SELECTION',
    status: 'PENDING',
    description: `Presented options for ${parsedIntent.category}; awaiting user selection & approval`,
  });

  return { agentResults, status: 'Awaiting Approval' };
}

function routeAfterParse(state) {
  if (state.needsClarification) {
    return END;
  }
  return 'planAndDelegate';
}

const workflowGraphBuilder = new StateGraph(WorkflowStateAnnotation)
  .addNode('parseIntent', parseIntentNode)
  .addNode('planAndDelegate', planAndDelegateNode)
  .addNode('executeReadOnlyAgents', executeReadOnlyAgentsNode)
  .addEdge(START, 'parseIntent')
  .addConditionalEdges('parseIntent', routeAfterParse, {
    planAndDelegate: 'planAndDelegate',
    [END]: END,
  })
  .addEdge('planAndDelegate', 'executeReadOnlyAgents')
  .addEdge('executeReadOnlyAgents', END);

const compiledWorkflowGraph = workflowGraphBuilder.compile({ checkpointer });

module.exports = {
  compiledWorkflowGraph,
  updateStepStatus,
  syncWorkflow,
};
