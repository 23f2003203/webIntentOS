const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const notificationService = require('../services/notificationService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const data = await notificationService.listNotifications(req.user._id);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    const data = await notificationService.markAllAsRead(req.user._id);
    return sendSuccess(res, data, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const updated = await notificationService.markAsRead(req.user._id, req.params.id);
    if (!updated) return sendError(res, 'Notification not found', 404);
    return sendSuccess(res, { notification: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
