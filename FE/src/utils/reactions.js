export const REACTIONS = [
  { type: "LIKE", emoji: "👍", label: "Thích" },
  { type: "LOVE", emoji: "❤️", label: "Yêu thích" },
  { type: "LAUGH", emoji: "😂", label: "Haha" },
  { type: "SURPRISED", emoji: "😮", label: "Wow" },
  { type: "SAD", emoji: "😢", label: "Buồn" },
  { type: "ANGRY", emoji: "😡", label: "Phẫn nộ" },
];

const POSTS_KEY = "miniSocialPosts";
const POSTS_EVENT = "miniSocialPostsUpdated";

export function reactionOf(typeOrEmoji) {
  return (
    REACTIONS.find(
      (item) => item.type === typeOrEmoji || item.emoji === typeOrEmoji,
    ) || null
  );
}

function normalizeReaction(item) {
  if (!item || item.userId == null) return null;

  const match = reactionOf(item.type || item.emoji);

  if (!match) return null;

  return {
    userId: String(item.userId),
    type: match.type,
    emoji: match.emoji,
    label: match.label,
  };
}

export function readReactions(entity) {
  if (Array.isArray(entity?.reactions)) {
    return entity.reactions.map(normalizeReaction).filter(Boolean);
  }

  const likedBy = Array.isArray(entity?.likedBy)
    ? entity.likedBy.map(String)
    : entity?.liked
      ? ["1"]
      : [];

  return likedBy.map((userId) => ({
    userId,
    type: "LIKE",
    emoji: "👍",
    label: "Thích",
  }));
}

export function myReaction(entity, userId) {
  return (
    readReactions(entity).find((item) => item.userId === String(userId)) ||
    null
  );
}

export function nextReactions(list, userId, typeOrEmoji) {
  const chosen = reactionOf(typeOrEmoji);

  if (!chosen) {
    return readReactions({ reactions: list });
  }

  const uid = String(userId);
  const current = readReactions({ reactions: Array.isArray(list) ? list : [] });
  const mine = current.find((item) => item.userId === uid);
  const rest = current.filter((item) => item.userId !== uid);

  if (mine?.type === chosen.type) {
    return rest;
  }

  return [
    ...rest,
    {
      userId: uid,
      type: chosen.type,
      emoji: chosen.emoji,
      label: chosen.label,
    },
  ];
}

export function toggleReaction(entity, userId, typeOrEmoji) {
  const hadReaction = Boolean(myReaction(entity, userId));
  const reactions = nextReactions(readReactions(entity), userId, typeOrEmoji);
  const hasReaction = reactions.some(
    (item) => item.userId === String(userId),
  );
  let likeCount = Number(entity?.likeCount) || 0;

  if (!hadReaction && hasReaction) {
    likeCount += 1;
  }

  if (hadReaction && !hasReaction) {
    likeCount = Math.max(0, likeCount - 1);
  }

  return {
    ...entity,
    reactions,
    likedBy: reactions.map((item) => item.userId),
    likeCount,
  };
}

export function reactionCounts(entity) {
  const counts = new Map();

  readReactions(entity).forEach((item) => {
    counts.set(item.type, (counts.get(item.type) || 0) + 1);
  });

  return REACTIONS.filter((item) => counts.has(item.type)).map((item) => ({
    ...item,
    count: counts.get(item.type),
  }));
}

export function reactionStat(entity) {
  const counts = reactionCounts(entity);
  const people = readReactions(entity).length;
  const legacy = Number(entity?.likeCount) || 0;
  const onlyLike =
    counts.length === 0 ||
    (counts.length === 1 && counts[0].type === "LIKE");

  return {
    emojis: counts.length ? counts.map((item) => item.emoji).join("") : "👍",
    total: Math.max(legacy, people),
    label: onlyLike ? "lượt thích" : "cảm xúc",
  };
}

export function formatReactionStat(entity, withLabel = true) {
  const stat = reactionStat(entity);

  return withLabel
    ? `${stat.emojis} ${stat.total} ${stat.label}`
    : `${stat.emojis} ${stat.total}`;
}

export function commitPostReaction(postId, userId, type) {
  try {
    const parsed = JSON.parse(localStorage.getItem(POSTS_KEY) || "[]");

    if (!Array.isArray(parsed)) return null;

    const index = parsed.findIndex(
      (post) => post && String(post.id) === String(postId),
    );

    if (index < 0) return null;

    const previous = myReaction(parsed[index], userId);
    const post = toggleReaction(parsed[index], userId, type);
    parsed[index] = post;
    localStorage.setItem(POSTS_KEY, JSON.stringify(parsed));
    window.dispatchEvent(new Event(POSTS_EVENT));

    return {
      post,
      previous,
      current: myReaction(post, userId),
    };
  } catch {
    return null;
  }
}
