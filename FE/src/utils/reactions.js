export const REACTIONS = [
  { type: "LIKE", emoji: "👍", label: "Thích" },
  { type: "LOVE", emoji: "❤️", label: "Yêu thích" },
  { type: "LAUGH", emoji: "😂", label: "Haha" },
  { type: "SURPRISED", emoji: "😮", label: "Wow" },
  { type: "SAD", emoji: "😢", label: "Buồn" },
  { type: "ANGRY", emoji: "😡", label: "Phẫn nộ" },
];

export function reactionOf(typeOrEmoji) {
  return (
    REACTIONS.find(
      (item) => item.type === typeOrEmoji || item.emoji === typeOrEmoji,
    ) || null
  );
}

export function reactionCounts(entity) {
  const map = entity?.reactionCounts;
  if (map && typeof map === "object" && !Array.isArray(map)) {
    return REACTIONS.map((item) => ({
      ...item,
      count: Number(map[item.type] || 0),
    })).filter((item) => item.count > 0);
  }

  return [];
}

export function formatReactionStat(entity) {
  const counts = reactionCounts(entity);
  const total = counts.reduce((sum, item) => sum + item.count, 0) || Number(entity?.likeCount || 0);
  if (!total) return "0 cảm xúc";
  const emojis = counts.map((item) => item.emoji).join("") || "👍";
  return `${emojis} ${total} cảm xúc`;
}
