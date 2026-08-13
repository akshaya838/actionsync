const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text: String,
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const actionItemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true },
  assignedTo: { type: String, default: 'Unassigned' }, // name string — meeting participants aren't always registered users
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Overdue'], default: 'Pending' },
  dueDate: { type: String, default: 'No deadline specified' }, // free text: AI extraction rarely yields a clean ISO date
  comments: [commentSchema],
}, { timestamps: true });

actionItemSchema.index({ status: 1, priority: 1, meeting: 1 });

module.exports = mongoose.model('ActionItem', actionItemSchema);
