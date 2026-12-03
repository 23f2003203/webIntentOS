const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const walletController = require('../controllers/walletController');

const router = express.Router();
router.use(authMiddleware);

const topupSchema = z.object({
  amount: z.number().positive('Amount must be positive').max(500000),
  description: z.string().max(120).optional(),
  idempotencyKey: z.string().optional(),
});

router.get('/', walletController.getWallet);
router.post('/topup', validateBody(topupSchema), walletController.topupWallet);
router.get('/transactions', walletController.listTransactions);

module.exports = router;
