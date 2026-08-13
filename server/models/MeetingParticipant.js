const mongoose = require('mongoose');

// Separate collection, not embedded on Meeting: a participant's session has its own
// lifecycle (join, leave, reconnect, device swap) that's written to far more often
// than the meeting document itself, and is queried independently by the participant
// panel's real-time updates — embedding it would mean rewriting the whole meeting
// document on every join/leave/speaking-state change.
const meetingParticipantSchema = new mongoose.Schema({
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null if joined as a guest name only
  name: { type: String, required: true },
  role: { type: String, enum: ['Organizer', 'Member', 'Admin'], default: 'Member' },
  deviceType: { type: String, enum: ['Desktop', 'Mobile', 'Tablet'], default: 'Desktop' },
  connectionStatus: { type: String, enum: ['connected', 'disconnected'], default: 'connected' },
  isSpeaking: { type: Boolean, default: false }, // true only while that participant's own recognizer has interim/final results flowing — never inferred for anyone else
  lastSpokeAt: Date,
  joinedAt: { type: Date, default: Date.now },
  leftAt: Date,
  socketId: String, // current Socket.IO connection, for targeted emits
}, { timestamps: true });

meetingParticipantSchema.index({ meeting: 1, connectionStatus: 1 });

module.exports = mongoose.model('MeetingParticipant', meetingParticipantSchema);
