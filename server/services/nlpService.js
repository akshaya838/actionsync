// nlpService — the deterministic half of the NLP/AI pipeline (spec section 14/51).
// Runs before the AI call, entirely without a model: tokenization, sentence
// segmentation, stopword removal, and frequency-based keyphrase/topic extraction.
// This is what "topic detection" means in the classic NLP sense, kept separate from
// the AI's abstractive summarization so each piece is independently explainable in a viva.

// NOTE: the whole concatenated string is wrapped in parentheses before .split() —
// without them, .split(' ') only binds to the LAST string literal (JS method-call
// precedence beats +), silently producing a near-empty stopword set.
const STOPWORDS = new Set(
  (
    'a an the and or but if so to of in on at for with is are was were be been being this that ' +
    'these those i we you he she it they them his her its our your their will would can could ' +
    'should shall may might must not no do does did done have has had just also very really then ' +
    'than about into over under again further here there when where why how all any both each few ' +
    'more most other some such only own same'
  ).split(' ')
);

/** Splits text into sentences on sentence-ending punctuation. */
function segmentSentences(text) {
  return (text || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
}

/** Lowercase, strip punctuation, drop stopwords and short tokens — normalization + tokenization. */
function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w));
}

/** Frequency-based keyphrase/topic extraction — deterministic, no model call. */
function extractTopics(text, max = 6) {
  const freq = {};
  tokenize(text).forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));
}

module.exports = { segmentSentences, tokenize, extractTopics };
