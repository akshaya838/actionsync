// aiService — despite the filename (kept so nothing else has to change its imports),
// this is now a fully OFFLINE, RULE-BASED analyzer. No external API, no API key, no
// network call, no cost, no hallucination risk. This exists because a real deployment
// would plug in an LLM here (that version of this file — using the Anthropic API — is
// what actionsync.html, the standalone demo, actually runs), but for a simple
// zero-dependency MERN project this rule-based version needs nothing but Node.
//
// Everything it extracts is a direct, explainable consequence of pattern matching on
// the transcript text — perfect for a viva, since "why did it say that?" always has a
// one-line answer instead of "the model decided to."
const { segmentSentences, extractTopics } = require('./nlpService');

const DECISION_PATTERNS = [
  /\bwe(?:'ve| have)? decided\b/i,
  /\bwe(?:'ll| will) go with\b/i,
  /\bdecision(?: is)?:/i,
  /\bwe(?:'re| are) going with\b/i,
  /\bit(?:'s| is) agreed\b/i,
  /\bwe agreed to\b/i,
];

const ACTION_PATTERNS = [
  { re: /\bi(?:'ll| will)\s+(.+)/i, assigneeFromSpeaker: true },
  { re: /\bi(?:'m| am) going to\s+(.+)/i, assigneeFromSpeaker: true },
  { re: /^([A-Z][a-z]+),?\s+(?:can|could) you\s+(.+)/i, assigneeGroup: 1, taskGroup: 2 },
  { re: /^([A-Z][a-z]+)\s+will\s+(.+)/i, assigneeGroup: 1, taskGroup: 2 },
  { re: /\bsomeone (?:should|needs to)\s+(.+)/i, taskGroup: 1 }, // deliberately no assignee — spec section 67
  { re: /\bwe need to\s+(.+)/i, taskGroup: 1 },
];

const DEADLINE_PATTERNS = [
  /\b(today|tomorrow|tonight)\b/i,
  /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\bnext week\b/i,
  /\bend of (the )?(week|month|day)\b/i,
  /\b\d{1,2}(st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/i,
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}\b/i,
];

const PRIORITY_KEYWORDS = {
  Critical: /\burgent(ly)?\b|\bcritical\b|\bASAP\b|\bimmediately\b/i,
  High: /\bimportant\b|\bhigh priority\b|\bmust\b/i,
  Low: /\bwhenever\b|\bno rush\b|\blow priority\b/i,
};

function detectPriority(text) {
  if (PRIORITY_KEYWORDS.Critical.test(text)) return 'Critical';
  if (PRIORITY_KEYWORDS.High.test(text)) return 'High';
  if (PRIORITY_KEYWORDS.Low.test(text)) return 'Low';
  return 'Medium';
}

function detectDeadline(text) {
  for (const re of DEADLINE_PATTERNS) {
    const m = text.match(re);
    if (m) return m[0]; // the literal wording, never an invented date (spec section 22/49)
  }
  return 'No deadline specified';
}

/**
 * Analyzes transcript segments — each { text, participantName } — and extracts
 * summary, decisions, and action items using deterministic pattern matching.
 * Accepts either an array of segments (preferred, gives real assignee attribution)
 * or a plain string (falls back to segment-less analysis, assignee always
 * "Unassigned" since there's no speaker to attribute to).
 */
function analyzeTranscript(segmentsOrText, isFinal = false) {
  const segments = Array.isArray(segmentsOrText)
    ? segmentsOrText
    : segmentSentences(segmentsOrText).map((text) => ({ text, participantName: null }));

  const fullText = segments.map((s) => s.text).join(' ');
  if (!fullText.trim()) {
    return { summary: '', discussionPoints: [], decisions: [], actionItems: [], importantDates: [] };
  }

  const decisions = [];
  const actionItems = [];
  const importantDatesSet = new Set();

  segments.forEach((seg) => {
    const sentences = segmentSentences(seg.text);
    sentences.forEach((sentence) => {
      if (DECISION_PATTERNS.some((re) => re.test(sentence))) {
        decisions.push(sentence.trim());
      }

      for (const pattern of ACTION_PATTERNS) {
        const m = sentence.match(pattern.re);
        if (!m) continue;
        const task = (pattern.taskGroup ? m[pattern.taskGroup] : m[1]).replace(/[.!?]+$/, '').trim();
        const assignee = pattern.assigneeFromSpeaker
          ? (seg.participantName || 'Unassigned')
          : pattern.assigneeGroup
          ? m[pattern.assigneeGroup]
          : 'Unassigned';
        const dueDate = detectDeadline(sentence);
        if (dueDate !== 'No deadline specified') importantDatesSet.add(dueDate);
        actionItems.push({ task, assignee, dueDate, priority: detectPriority(sentence) });
        break; // one action per sentence is enough — avoids double-matching
      }
    });
  });

  // Extractive summary: the sentences with the highest concentration of
  // frequently-repeated non-stopword terms — i.e. "what this transcript is mostly
  // about," picked from the transcript's own words, never generated (spec section 17/18).
  const topWords = new Set(extractTopics(fullText, 10).map((w) => w.toLowerCase()));
  const allSentences = segmentSentences(fullText);
  const scored = allSentences.map((s, i) => {
    const words = s.toLowerCase().split(/\W+/);
    const score = words.filter((w) => topWords.has(w)).length + (i === 0 ? 0.5 : 0); // slight lead-sentence bias
    return { s, score };
  });
  const summarySentences = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, isFinal ? 4 : 2)
    .map((x) => x.s);
  // Keep summary sentences in their original transcript order, not score order.
  const summary = allSentences.filter((s) => summarySentences.includes(s)).join(' ');

  return {
    summary: summary || allSentences.slice(0, 2).join(' '),
    discussionPoints: extractTopics(fullText, 5),
    decisions: [...new Set(decisions)],
    actionItems,
    importantDates: [...importantDatesSet],
  };
}

module.exports = { analyzeTranscript };
