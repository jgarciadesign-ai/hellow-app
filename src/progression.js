const levels = [
  [0, 'Wallflower', '🌱'], [91, 'Acquaintance', '👋'], [182, 'Regular', '☕'],
  [273, 'Mingler', '🥂'], [364, 'Conversationalist', '💬'], [455, 'Social Butterfly', '🦋'],
  [546, 'Networker', '🔗'], [636, 'Icebreaker', '🧊'], [727, 'Storyteller', '📖'],
  [818, 'Charmer', '✨'], [909, 'Life-of-the-Party', '🪩'], [1000, 'Iconic Presence', '👑']
];

export function getSocialLevelInfo(count = 0) {
  const safeCount = Math.max(0, count);
  const index = levels.findLastIndex(([minimum]) => safeCount >= minimum);
  const [minimum, title, emoji] = levels[index];
  const next = levels[index + 1];
  return {
    count: safeCount, title, emoji, degree: index + 1, isIconic: !next,
    tierMax: next?.[0] ?? minimum, nextLevelDegree: next ? index + 2 : null,
    nextLevelTitle: next?.[1], nextLevelEmoji: next?.[2], remaining: next ? next[0] - safeCount : 0,
    progressPct: next ? (safeCount - minimum) / (next[0] - minimum) * 100 : 100
  };
}

export function getRewardOdds(level) {
  const step = Math.max(0, Math.min(11, level - 1));
  const rare = 25 + 2 * step;
  const epic = 5 + step;
  return { Common: 100 - rare - epic, Rare: rare, Epic: epic };
}
