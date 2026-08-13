// socketService — the real-time layer (spec section 11). Each participant's browser
// holds one socket per live meeting. Speech never crosses the network as audio —
// only the recognized text of each final segment — so this stays lightweight even
// with several participants talking over the course of a long meeting.
//
// Rooms: every meeting gets a Socket.IO room named `meeting:<meetingId>`. Joining that
// room is what lets "broadcast to everyone in this meeting" (io.to(room).emit(...))
// reach exactly the right set of browsers without the server tracking sockets itself.
const Meeting = require('../models/Meeting');
const MeetingParticipant = require('../models/MeetingParticipant');
const { extractTopics } = require('./nlpService');
const { analyzeIfMeaningfulChange } = require('./meetingAnalysisService');

function roomName(meetingId) { return `meeting:${meetingId}`; }

function initSocket(io) {
  io.on('connection', (socket) => {
    // ---- Participant joins a meeting room ----
    socket.on('join-meeting', async ({ meetingId, name, role, deviceType }) => {
      socket.join(roomName(meetingId));
      socket.data.meetingId = meetingId;
      socket.data.name = name;

      const participant = await MeetingParticipant.findOneAndUpdate(
        { meeting: meetingId, name },
        { role, deviceType, connectionStatus: 'connected', socketId: socket.id, joinedAt: new Date(), leftAt: null },
        { upsert: true, new: true }
      );

      const roster = await MeetingParticipant.find({ meeting: meetingId, connectionStatus: 'connected' });
      io.to(roomName(meetingId)).emit('participant-joined', { participant, roster });
    });

    // ---- A transcript segment finalized on one participant's device ----
    socket.on('transcript-segment', async ({ meetingId, participantId, participantName, text, type }) => {
      const meeting = await Meeting.findById(meetingId);
      if (!meeting) return;

      // Shared Device mode: never attribute to an individual, no matter what the
      // client sends — the server is the source of truth for this rule (spec section 52).
      const speakerName = meeting.mode === 'shared' ? 'Speaker' : participantName;

      const segment = { participant: participantId || undefined, participantName: speakerName, text, type: type || 'final' };
      meeting.transcript.push(segment);

      const fullText = meeting.transcript.filter((s) => s.type !== 'bookmark').map((s) => s.text).join(' ');
      meeting.topics = extractTopics(fullText); // deterministic — cheap enough to run on every segment
      await meeting.save();

      io.to(roomName(meetingId)).emit('transcript-updated', {
        segment: meeting.transcript[meeting.transcript.length - 1],
        topics: meeting.topics,
      });

      // Debounced AI pass — same batching rule as the REST path, so live speech
      // doesn't trigger a model call per sentence (spec section 50).
      const insights = await analyzeIfMeaningfulChange(meeting).catch(() => null);
      if (insights) {
        meeting.aiSummary = insights.summary;
        meeting.discussionPoints = insights.discussionPoints;
        meeting.decisions = insights.decisions;
        meeting.importantDates = insights.importantDates;
        meeting.actionItemsSnapshot = insights.actionItems;
        await meeting.save();
        io.to(roomName(meetingId)).emit('ai-insight-update', { insights });
      }
    });

    // ---- Speaking-state indicator — driven by that participant's own recognizer only ----
    socket.on('speaking-state', async ({ meetingId, participantId, isSpeaking }) => {
      await MeetingParticipant.findByIdAndUpdate(participantId, { isSpeaking, lastSpokeAt: isSpeaking ? new Date() : undefined });
      socket.to(roomName(meetingId)).emit('participant-speaking', { participantId, isSpeaking });
    });

    // ---- Organizer ends the meeting ----
    socket.on('meeting-ended', ({ meetingId, minutes }) => {
      io.to(roomName(meetingId)).emit('meeting-ended', { minutes });
    });

    // ---- Disconnect / leave ----
    socket.on('leave-meeting', (payload) => handleLeave(io, socket, payload));
    socket.on('disconnect', () => handleLeave(io, socket, { meetingId: socket.data.meetingId }));
  });
}

async function handleLeave(io, socket, { meetingId }) {
  if (!meetingId) return;
  await MeetingParticipant.findOneAndUpdate(
    { meeting: meetingId, socketId: socket.id },
    { connectionStatus: 'disconnected', leftAt: new Date() }
  );
  const roster = await MeetingParticipant.find({ meeting: meetingId, connectionStatus: 'connected' });
  io.to(roomName(meetingId)).emit('participant-left', { name: socket.data.name, roster });
  socket.leave(roomName(meetingId));
}

module.exports = { initSocket };
