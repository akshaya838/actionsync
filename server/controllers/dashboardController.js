const Meeting = require('../models/Meeting');
const ActionItem = require('../models/ActionItem');

// GET /api/dashboard/stats
async function getStats(req, res, next) {
  try {
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

    const [totalMeetings, meetingsThisMonth, pending, completed, overdue] = await Promise.all([
      Meeting.countDocuments(),
      Meeting.countDocuments({ date: { $gte: startOfMonth } }),
      ActionItem.countDocuments({ status: 'Pending' }),
      ActionItem.countDocuments({ status: 'Completed' }),
      ActionItem.countDocuments({ status: 'Overdue' }),
    ]);

    res.json({ totalMeetings, meetingsThisMonth, pendingActions: pending, completedActions: completed, overdueActions: overdue });
  } catch (err) { next(err); }
}

// GET /api/dashboard/activity — meetings over time + action items by status, for the charts
async function getActivity(req, res, next) {
  try {
    const meetingsByMonth = await Meeting.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const actionItemsByStatus = await ActionItem.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    res.json({ meetingsByMonth, actionItemsByStatus });
  } catch (err) { next(err); }
}

module.exports = { getStats, getActivity };
