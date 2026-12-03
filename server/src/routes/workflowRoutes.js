const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const workflowController = require('../controllers/workflowController');

const router = express.Router();
router.use(authMiddleware);

const createSchema = z.object({
  intent: z.string().min(2).max(600),
  clarificationContext: z.record(z.any()).optional(),
});

const selectSchema = z.object({
  type: z.enum(['ADD_TO_CART', 'SELECT_FLIGHT', 'SELECT_HOTEL']),
  itemId: z.string().min(1),
  options: z.record(z.any()).optional(),
});

router.get('/', workflowController.listWorkflows);
router.get('/:id', workflowController.getWorkflowById);
router.post('/', validateBody(createSchema), workflowController.createWorkflow);
router.post('/:id/select', validateBody(selectSchema), workflowController.selectWorkflowOption);
router.post('/:id/prepare-payment', workflowController.prepareWorkflowPayment);
router.post('/:id/resume', workflowController.resumeWorkflow);
router.post('/:id/cancel', workflowController.cancelWorkflowHandler);

module.exports = router;
