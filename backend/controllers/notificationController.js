const Notification = require("../models/Notification");

// @desc   List my notifications
// @route  GET /api/notifications
const getNotifications = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.json({ success: true, notifications, unreadCount });
};

// @desc   Mark one notification read
// @route  PATCH /api/notifications/:id/read
const markRead = async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!notification)
    return res.status(404).json({ success: false, message: "Notification not found" });

  notification.isRead = true;
  await notification.save();
  res.json({ success: true, notification });
};

// @desc   Mark all my notifications read
// @route  PATCH /api/notifications/read-all
const markAllRead = async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { isRead: true }
  );
  res.json({ success: true, message: "All notifications marked as read" });
};

module.exports = { getNotifications, markRead, markAllRead };
