const Meeting = require('../models/Meeting');
const MeetingParticipant = require('../models/MeetingParticipant');
const { generateFinalMinutes } = require('../services/meetingAnalysisService');

async function createMeeting(req, res, next) {
  try {
    const meeting = await Meeting.create({ ...req.body, organizer: req.user._id, status: 'Live' });
    // The organizer is the meeting's first participant — this is what the
    // participant panel renders from the moment the meeting goes live.
    await MeetingParticipant.create({
      meeting: meeting._id, user: req.user._id, name: req.user.name, role: req.user.role,
    });
    res.status(201).json(meeting);
  } catch (err) { next(err); }
}

// GET /api/meetings?title=&meetingType=&participant=
async function getMeetings(req, res, next) {
  try {
    const { title, meetingType, participant, date } = req.query;
    const filter = {};
    if (title) filter.$text = { $search: title };
    if (meetingType) filter.meetingType = meetingType;
    if (participant) filter.participants = participant;
    if (date) filter.date = new Date(date);

    const meetings = await Meeting.find(filter).sort({ date: -1 });
    res.json(meetings);
  } catch (err) { next(err); }
}

async function getMeeting(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json(meeting);
  } catch (err) { next(err); }
}

// GET /api/meetings/by-code/:code — resolves a typed/scanned meeting ID to a meeting,
// for the "Join Meeting" flow (spec section 2/31).
async function getMeetingByCode(req, res, next) {
  try {
    const meeting = await Meeting.findOne({ code: req.params.code.toUpperCase(), status: 'Live' });
    if (!meeting) return res.status(404).json({ message: "No live meeting found with that ID. Double-check with the organizer." });
    res.json(meeting);
  } catch (err) { next(err); }
}

async function updateMeeting(req, res, next) {
  try {
    const meeting = await Meeting.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json(meeting);
  } catch (err) { next(err); }
}

async function deleteMeeting(req, res, next) {
  try {
    const meeting = await Meeting.findByIdAndDelete(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json({ message: 'Meeting deleted' });
  } catch (err) { next(err); }
}

// POST /api/meetings/:id/join — REST fallback / initial state fetch before the socket
// connects. The socket's own `join-meeting` event (socketService.js) is what actually
// drives the live participant panel; this endpoint just registers the participant and
// hands back what the client needs to render the room on first paint.
async function joinMeeting(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    if (meeting.status !== 'Live') return res.status(409).json({ message: 'This meeting is not currently live.' });

    const participant = await MeetingParticipant.findOneAndUpdate(
      { meeting: meeting._id, name: req.body.name || req.user.name },
      { user: req.user._id, role: req.user.role, deviceType: req.body.deviceType || 'Desktop', connectionStatus: 'connected', joinedAt: new Date(), leftAt: null },
      { upsert: true, new: true }
    );
    const roster = await MeetingParticipant.find({ meeting: meeting._id, connectionStatus: 'connected' });
    res.status(200).json({ meeting, participant, roster });
  } catch (err) { next(err); }
}

async function leaveMeeting(req, res, next) {
  try {
    await MeetingParticipant.findOneAndUpdate(
      { meeting: req.params.id, name: req.body.name || req.user.name },
      { connectionStatus: 'disconnected', leftAt: new Date() }
    );
    res.json({ message: 'Left meeting' });
  } catch (err) { next(err); }
}

// POST /api/meetings/:id/transcript — append a live transcript segment (REST fallback;
// normally this arrives over the socket for lower latency, see socketService.js)
async function appendTranscript(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    // Shared Device mode never attributes to an individual, regardless of what's sent.
    const participantName = meeting.mode === 'shared' ? 'Speaker' : req.body.participantName;
    meeting.transcript.push({ ...req.body, participantName });
    await meeting.save();
    res.status(201).json(meeting.transcript[meeting.transcript.length - 1]);
  } catch (err) { next(err); }
}

async function getTranscript(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.params.id).select('transcript');
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json(meeting.transcript);
  } catch (err) { next(err); }
}

// Called from End Meeting — runs the final AI pass and stores the minutes on the meeting.
async function finalizeMeeting(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

    const insights = await generateFinalMinutes(meeting);
    meeting.aiSummary = insights.summary;
    meeting.discussionPoints = insights.discussionPoints;
    meeting.decisions = insights.decisions;
    meeting.importantDates = insights.importantDates;
    meeting.actionItemsSnapshot = insights.actionItems;
    meeting.status = 'Completed';
    meeting.endTime = new Date();
    await meeting.save();
    await MeetingParticipant.updateMany({ meeting: meeting._id, connectionStatus: 'connected' }, { connectionStatus: 'disconnected', leftAt: new Date() });

    res.json(meeting);
  } catch (err) { next(err); }
}

module.exports = {
  createMeeting, getMeetings, getMeeting, getMeetingByCode, updateMeeting, deleteMeeting,
  joinMeeting, leaveMeeting, appendTranscript, getTranscript, finalizeMeeting,
};
