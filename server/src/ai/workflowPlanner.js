const { z } = require('zod');
const { routeDomainAgents } = require('./domainRouter');

const WorkflowPlanSchema = z.object({
  workflowName: z.string(),
  selectedAgents: z.array(z.string()).min(1),
  steps: z.array(
    z.object({
      stepId: z.string(),
      title: z.string(),
      description: z.string(),
      agent: z.string(),
    })
  ),
});

function buildWorkflowPlan(parsedIntent) {
  const selectedAgents = routeDomainAgents(parsedIntent);
  const steps = [
    {
      stepId: 'intent_received',
      title: 'Intent Received',
      description: `Received: "${parsedIntent.objective}"`,
      agent: 'Supervisor',
    },
    {
      stepId: 'intent_parsed',
      title: 'Intent Parsed',
      description: `Classified as ${parsedIntent.category}`,
      agent: 'Supervisor',
    },
    {
      stepId: 'supervisor_planning',
      title: 'Supervisor Planning',
      description: `Assigned agents: ${selectedAgents.join(', ')}`,
      agent: 'Supervisor',
    },
  ];

  if (selectedAgents.includes('Shopping Agent')) {
    steps.push({
      stepId: 'shopping_search',
      title: 'Shopping Agent Searching',
      description: 'Searching & comparing matching products in MongoDB catalogue',
      agent: 'Shopping Agent',
    });
  }

  if (selectedAgents.includes('Flight Agent')) {
    steps.push({
      stepId: 'flight_search',
      title: 'Flight Agent Searching',
      description: 'Searching simulated flight schedules and fares',
      agent: 'Flight Agent',
    });
  }

  if (selectedAgents.includes('Hotel Agent')) {
    steps.push({
      stepId: 'hotel_search',
      title: 'Hotel Agent Searching',
      description: 'Searching simulated hotel availability and room rates',
      agent: 'Hotel Agent',
    });
  }

  if (selectedAgents.includes('Payment Agent') && parsedIntent.category === 'Transaction Checking') {
    steps.push({
      stepId: 'payment_check',
      title: 'Payment Agent Inspecting Ledger',
      description: 'Checking Demo Wallet balance and recent ledger transactions',
      agent: 'Payment Agent',
    });
  } else {
    steps.push({
      stepId: 'options_presented',
      title: 'Options Presented',
      description: 'Presenting curated comparison results for your selection',
      agent: 'Supervisor',
    });
    steps.push({
      stepId: 'user_approval',
      title: 'User Approval',
      description: 'Awaiting explicit user permission for selections & consequential actions',
      agent: 'Supervisor',
    });
    if (selectedAgents.includes('Payment Agent')) {
      steps.push({
        stepId: 'payment_authorization',
        title: 'Payment Authorization',
        description: 'Payment Agent prepares simulated debit request for user approval',
        agent: 'Payment Agent',
      });
    }
    steps.push({
      stepId: 'execution',
      title: 'Execution',
      description: 'Executing approved backend state changes',
      agent: 'Supervisor',
    });
    steps.push({
      stepId: 'verification',
      title: 'Verification',
      description: 'Verifying persisted MongoDB records and ledger integrity',
      agent: 'Supervisor',
    });
  }

  steps.push({
    stepId: 'completed',
    title: 'Completed',
    description: 'Workflow finalized with verified audit trail',
    agent: 'Supervisor',
  });

  const shortTitle =
    parsedIntent.objective.length > 52
      ? `${parsedIntent.objective.slice(0, 52)}...`
      : parsedIntent.objective;

  return WorkflowPlanSchema.parse({
    workflowName: `${parsedIntent.category}: ${shortTitle}`,
    selectedAgents,
    steps,
  });
}

module.exports = { buildWorkflowPlan, WorkflowPlanSchema };
