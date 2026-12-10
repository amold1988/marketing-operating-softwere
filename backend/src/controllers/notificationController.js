const Notification = require('../models/Notification');
const NotificationService = require('../services/notifications/notificationService');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

exports.getNotifications = catchAsync(async (req, res) => {
  const { page=1, limit=20, unreadOnly } = req.query;
  const filter = { recipient: req.user._id };
  if (unreadOnly === 'true') filter.isRead = false;
  const skip = (Number(page)-1)*Number(limit);
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
    Notification.countDocuments(filter),
    NotificationService.getUnreadCount(req.user._id),
  ]);
  paginated(res, notifications, total, page, limit);
});

exports.getUnreadCount = catchAsync(async (req, res) => {
  const count = await NotificationService.getUnreadCount(req.user._id);
  success(res, { count });
});

exports.markRead = catchAsync(async (req, res) => {
  const notif = await NotificationService.markRead(req.params.id, req.user._id);
  success(res, { notification: notif });
});

exports.markAllRead = catchAsync(async (req, res) => {
  await NotificationService.markAllRead(req.user._id);
  success(res, {}, 'All notifications marked as read');
});

exports.deleteNotification = catchAsync(async (req, res) => {
  await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  success(res, {}, 'Notification deleted');
});

exports.createNotification = catchAsync(async (req, res) => {
  const notif = await NotificationService.create({ ...req.body, createdBy: req.user._id });
  success(res, { notification: notif }, 'Notification created', 201);
});
