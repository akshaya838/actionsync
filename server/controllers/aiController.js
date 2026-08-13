const Meeting = require('../models/Meeting');
const { analyzeIfMeaningfulChange, generateFinalMinutes } = require('../services/meetingAnalysisService');

// POST /api/ai/analyze-transcript  { meetingId }
// Called periodically by the client while a meeting is live (debounced — see spec section 36).
async function analyzeTranscript(req, res, next) {
  try {
    const { meetingId } = req.body;
    const meeting = await Meeting.findById(meetingId);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

    const insights = await analyzeIfMeaningfulChange(meeting);
    if (!insights) return res.json({ updated: false });

    meeting.aiSummary = insights.summary;
    meeting.discussionPoints = insights.discussionPoints;
    meeting.decisions = insights.decisions;
    meeting.importantDates = insights.importantDates;
    meeting.actionItemsSnapshot = insights.actionItems;
    await meeting.save();

    res.json({ updated: true, insights });
  } catch (err) { next(err); }
}

// POST /api/ai/generate-final-minutes  { meetingId }
async function generateFinalMinutesHandler(req, res, next) {
  try {
    const meeting = await Meeting.findById(req.body.meetingId);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    const insights = await generateFinalMinutes(meeting);
    res.json(insights);
  } catch (err) { next(err); }
}

module.exports = { analyzeTranscript, generateFinalMinutesHandler };
