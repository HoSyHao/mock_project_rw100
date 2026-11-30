import { addNotification } from "../Pages/notification/notificationUtils";
import {
    myReaction,
    REACTIONS,
    toggleReaction,
} from "./reactions";

export const STORY_REACTIONS = REACTIONS.map((item) => item.emoji);

export const MESSAGE_KEY = "miniSocialMessagesV2";
export const MESSAGE_EVENT = "miniSocialMessagesUpdated";

export function storyReactionOf(story, userId) {
    return myReaction(story, userId)?.emoji || "";
}

export function withStoryReaction(stories, storyId, userId, typeOrEmoji) {
    return stories.map((story) => {
        if (String(story.id) !== String(storyId)) {
            return story;
        }

        return toggleReaction(story, userId, typeOrEmoji);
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
