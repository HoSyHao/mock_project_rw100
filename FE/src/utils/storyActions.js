import { addNotification } from "../Pages/notification/notificationUtils";

export const STORY_REACTIONS = ["❤️", "😂", "😮", "😢", "😡"];

export const MESSAGE_KEY = "miniSocialMessagesV2";
export const MESSAGE_EVENT = "miniSocialMessagesUpdated";

export function storyReactionOf(story, userId) {
    const reactions = Array.isArray(story?.reactions) ? story.reactions : [];

    return (
        reactions.find((item) => String(item.userId) === String(userId))
            ?.emoji || ""
    );
}

export function withStoryReaction(stories, storyId, userId, emoji) {
    return stories.map((story) => {
        if (String(story.id) !== String(storyId)) {
            return story;
        }

        const reactions = Array.isArray(story.reactions) ? story.reactions : [];
        const mine = reactions.find(
            (item) => String(item.userId) === String(userId),
        );
        const rest = reactions.filter(
            (item) => String(item.userId) !== String(userId),
        );

        return {
            ...story,
            reactions:
                mine?.emoji === emoji
                    ? rest
                    : [...rest, { userId: String(userId), emoji }],
        };
    });
}

export function sendStoryReply({ senderId, receiverId, text, story }) {
    const content = String(text || "").trim();

    if (
        !content ||
        senderId == null ||
        receiverId == null ||
        String(senderId) === String(receiverId)
    ) {
        return false;
    }

    let current = [];

    try {
        const parsed = JSON.parse(localStorage.getItem(MESSAGE_KEY) || "[]");
        current = Array.isArray(parsed) ? parsed : [];
    } catch {
        current = [];
    }

    const message = {
        id: crypto.randomUUID(),
        senderId: String(senderId),
        receiverId: String(receiverId),
        text: content,
        storyReply: {
            storyId: story?.id ?? null,
            preview: story?.text || "Tin",
        },
        images: [],
        image: "",
        recalled: false,
        deletedBy: [],
        time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        }),
        createdAt: new Date().toISOString(),
    };

    try {
        localStorage.setItem(
            MESSAGE_KEY,
            JSON.stringify([...current, message]),
        );
    } catch {
        return false;
    }

    window.dispatchEvent(new Event(MESSAGE_EVENT));

    addNotification({
        type: "message",
        senderId,
        receiverId,
        messageId: message.id,
        message: "đã trả lời tin của bạn.",
    });

    return true;
}
