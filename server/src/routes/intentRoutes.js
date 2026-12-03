const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const intentController = require('../controllers/intentController');

const router = express.Router();
router.use(authMiddleware);

const intentSchema = z.object({
  intent: z.string().min(2, 'Please describe what you want to accomplish').max(600),
  clarificationContext: z.record(z.any()).optional(),
});

router.post('/', validateBody(intentSchema), intentController.submitIntent);
router.get('/', intentController.listIntents);

module.exports = router;
