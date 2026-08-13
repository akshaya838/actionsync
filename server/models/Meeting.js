const mongoose = require('mongoose');

// Embedded, not referenced: transcript segments only ever belong to one meeting,
// are always read together with it (the Live Meeting Room fetches the whole meeting
// in one call), and are never queried independently across meetings — so embedding
// avoids a join for the one screen that needs them. Each segment carries participantId
// so the frontend can attribute it to a specific joined participant, not just a name
// string, without a second round trip.
const transcriptSegmentSchema = new mongoose.Schema({
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'MeetingParticipant' },
  participantName: { type: String, required: true }, // denormalized for fast render; 'Speaker' in shared-device mode
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  isFinal: { type: Boolean, default: true },
  confidence: Number, // from the Web Speech API result, when available
  type: { type: String, enum: ['final', 'note', 'bookmark'], default: 'final' },
});

const actionItemSummarySchema = new mongoose.Schema({
  task: String,
  assignee: { type: String, default: 'Unassigned' },
  dueDate: { type: String, default: 'No deadline specified' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  confidence: Number, // internal only — never shown to the user as a raw number (spec section 23)
}, { _id: false });

function genMeetingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `ASX-${s}`;
}

const meetingSchema = new mongoose.Schema({
  code: { type: String, unique: true, default: genMeetingCode }, // what participants type/scan to join
  title: { type: String, required: true, trim: true },
  description: String,
  date: { type: Date, default: Date.now },
  startTime: Date,
  endTime: Date,
  location: String,
  meetingType: { type: String, enum: ['Project Planning', 'Standup', 'Client Call', 'Review', 'General'], default: 'General' },
  mode: { type: String, enum: ['individual', 'shared'], default: 'individual' }, // spec section 4/5
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [{ type: String }], // invited names, before they've necessarily joined
  agenda: String,
  transcript: [transcriptSegmentSchema],
  aiSummary: String,
  topics: [String], // from deterministic keyphrase extraction, not the AI call — see nlpService.js
  discussionPoints: [String],
  decisions: [String],
  importantDates: [String],
  actionItemsSnapshot: [actionItemSummarySchema], // raw AI output, before human approval
  status: { type: String, enum: ['Scheduled', 'In Progress', 'Live', 'Completed'], default: 'Scheduled' },
  duration: String,
}, { timestamps: true });

meetingSchema.index({ title: 'text', meetingType: 1, date: -1 });
// Note: no separate .index({ code: 1 }) here — `unique: true` on the field
// definition above already creates that index. Declaring both caused the
// "Duplicate schema index" warning at startup.

module.exports = mongoose.model('Meeting', meetingSchema);
