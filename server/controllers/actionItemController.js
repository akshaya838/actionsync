const ActionItem = require('../models/ActionItem');

async function createActionItem(req, res, next) {
  try {
    const item = await ActionItem.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(item);
  } catch (err) { next(err); }
}

// GET /api/action-items?status=&priority=&assignee=&dueDate=
async function getActionItems(req, res, next) {
  try {
    const { status, priority, assignee, meeting } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assignedTo = assignee;
    if (meeting) filter.meeting = meeting;

    const items = await ActionItem.find(filter).populate('meeting', 'title date').sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function getActionItem(req, res, next) {
  try {
    const item = await ActionItem.findById(req.params.id).populate('meeting', 'title date');
    if (!item) return res.status(404).json({ message: 'Action item not found' });
    res.json(item);
  } catch (err) { next(err); }
}

async function updateActionItem(req, res, next) {
  try {
    const item = await ActionItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: 'Action item not found' });
    res.json(item);
  } catch (err) { next(err); }
}

async function deleteActionItem(req, res, next) {
  try {
    const item = await ActionItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Action item not found' });
    res.json({ message: 'Action item deleted' });
  } catch (err) { next(err); }
}

module.exports = { createActionItem, getActionItems, getActionItem, updateActionItem, deleteActionItem };
