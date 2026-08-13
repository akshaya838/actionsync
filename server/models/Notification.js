const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['action_assigned', 'action_approved', 'deadline_approaching', 'action_overdue', 'meeting_scheduled', 'meeting_completed', 'minutes_generated'], required: true },
  title: { type: String, required: true },
  message: String,
  isRead: { type: Boolean, default: false },
  relatedMeeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting' },
  relatedActionItem: { type: mongoose.Schema.Types.ObjectId, ref: 'ActionItem' },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
