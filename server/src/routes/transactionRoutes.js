const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const walletController = require('../controllers/walletController');
const approvalController = require('../controllers/approvalController');

const router = express.Router();
router.use(authMiddleware);

const prepareSchema = z.object({
  workflowId: z.string().optional(),
  amount: z.number().positive(),
  title: z.string().optional(),
  description: z.string().optional(),
  itemSummary: z.string().optional(),
  exactParameters: z.record(z.any()).optional(),
});

const authorizeSchema = z.object({
  approvalId: z.string().min(1),
});

router.post('/prepare', validateBody(prepareSchema), walletController.preparePayment);
router.post('/authorize', validateBody(authorizeSchema), (req, res, next) => {
  req.params.id = req.body.approvalId;
  return approvalController.approveAction(req, res, next);
});
router.get('/', walletController.listTransactions);
router.get('/:id', walletController.getTransactionById);

module.exports = router;
