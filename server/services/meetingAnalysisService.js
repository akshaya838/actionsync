// meetingAnalysisService — batching/debouncing logic sits here, not in the controller,
// so both the live-transcript route and the end-meeting route can reuse it.
const { analyzeTranscript } = require('./aiService');

// Kept deliberately low: understanding the speech is the product's core job, so a
// short or quiet meeting still needs to be read and summarized, not left waiting for
// a large batch of speech that may never come. Pair this with a standing client-side
// timer (see the frontend) that forces a re-check periodically regardless of length.
const MIN_NEW_CHARS = 12;

function buildTranscriptText(segments) {
  return segments
    .filter((s) => s.type !== 'bookmark')
    .map((s) => s.text)
    .join(' ');
}

// Passes real segments (not just flattened text) to the analyzer so action items
// can be attributed to the participant who actually said them, not left Unassigned.
function usableSegments(segments) {
  return segments
    .filter((s) => s.type !== 'bookmark')
    .map((s) => ({ text: s.text, participantName: s.participantName }));
}

function analyzeIfMeaningfulChange(meeting) {
  const fullText = buildTranscriptText(meeting.transcript);
  const previousLength = meeting._lastAnalyzedLength || 0;
  if (fullText.length - previousLength < MIN_NEW_CHARS) return null;

  const insights = analyzeTranscript(usableSegments(meeting.transcript), false);
  meeting._lastAnalyzedLength = fullText.length;
  return insights;
}

function generateFinalMinutes(meeting) {
  const fullText = buildTranscriptText(meeting.transcript);
  if (!fullText.trim()) {
    return { summary: '', discussionPoints: [], decisions: [], actionItems: [], importantDates: [] };
  }
  return analyzeTranscript(usableSegments(meeting.transcript), true);
}

module.exports = { analyzeIfMeaningfulChange, generateFinalMinutes, buildTranscriptText };
