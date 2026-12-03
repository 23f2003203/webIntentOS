const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const { getAgentRosterForUser } = require('../agents/agentCatalog');
const { runShoppingAgent } = require('../agents/shoppingAgent');
const { runFlightAgent } = require('../agents/flightAgent');
const { runHotelAgent } = require('../agents/hotelAgent');
const { runPaymentAgent } = require('../agents/paymentAgent');
const Workflow = require('../models/Workflow');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const agents = await getAgentRosterForUser(req.user._id);
    return sendSuccess(res, { agents });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const agents = await getAgentRosterForUser(req.user._id);
    const agent = agents.find((a) => a.id === req.params.id);
    if (!agent) return sendError(res, 'Agent not found', 404);
    return sendSuccess(res, { agent });
  } catch (err) {
    next(err);
  }
});

const executeSchema = z.object({
  query: z.string().optional().default(''),
  params: z.record(z.any()).optional().default({}),
});

router.post('/:id/execute', validateBody(executeSchema), async (req, res, next) => {
  try {
    const agentId = req.params.id;
    const { params } = req.body;

    const wf = await Workflow.create({
      userId: req.user._id,
      name: `Direct Agent Task (${agentId})`,
      originalIntent: req.body.query || `Direct execution on ${agentId}`,
      category: 'General Assistance',
      selectedAgents: [agentId],
      status: 'Running',
      currentStep: 'Agent Executing',
    });

    let output;
    if (agentId === 'shopping-agent') {
      output = await runShoppingAgent({
        userId: req.user._id,
        workflowId: wf._id,
        parsedIntent: { category: 'Shopping', budget: params.maxPrice || null, entities: params },
      });
    } else if (agentId === 'flight-agent') {
      output = await runFlightAgent({
        userId: req.user._id,
        workflowId: wf._id,
        parsedIntent: { category: 'Flight Booking', entities: params },
      });
    } else if (agentId === 'hotel-agent') {
      output = await runHotelAgent({
        userId: req.user._id,
        workflowId: wf._id,
        parsedIntent: { category: 'Hotel Booking', budget: params.maxPrice || null, entities: params },
      });
    } else if (agentId === 'payment-agent') {
      output = await runPaymentAgent({
        userId: req.user._id,
        workflowId: wf._id,
        mode: 'CHECK_WALLET',
        proposedAmount: Number(params.amount) || 0,
      });
    } else {
      return sendError(res, 'Unknown agent ID', 404);
    }

    wf.status = output.status === 'FAILED' ? 'Failed' : 'Completed';
    wf.currentStep = wf.status;
    wf.agentResults = { [agentId]: output };
    wf.completedAt = new Date();
    await wf.save();

    return sendSuccess(res, { output, workflow: wf }, 'Agent executed');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
