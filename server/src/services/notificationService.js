const Notification = require('../models/Notification');
const { emitToUser } = require('./socketService');

async function createNotification({ userId, workflowId = null, type = 'INFO', title, message, metadata = {} }) {
  const notification = await Notification.create({
    userId,
    workflowId,
    type,
    title,
    message,
    metadata,
  });

  emitToUser(userId, 'notification:new', notification);
  return notification;
}

async function listNotifications(userId, limit = 50) {
  const items = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
  const unreadCount = await Notification.countDocuments({ userId, read: false });
  return { items, unreadCount };
}

async function markAsRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { read: true } },
    { new: true }
  );
}

async function markAllAsRead(userId) {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
  return { unreadCount: 0 };
}

module.exports = {
  createNotification,
  listNotifications,
  markAsRead,
  markAllAsRead,
};
