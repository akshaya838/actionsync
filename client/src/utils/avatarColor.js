// Deterministic color per name — same person always gets the same color,
// used for avatar bubbles across Dashboard, Meetings, and Live Meeting.
const COLORS = ['#3454D1', '#E14B2A', '#1E8A5F', '#B9791A', '#7C4DFF', '#0891B2'];

export function avatarColor(name) {
  let hash = 0;
  for (const ch of name || '?') hash = (hash * 31 + ch.charCodeAt(0)) % COLORS.length;
  return COLORS[hash];
}
