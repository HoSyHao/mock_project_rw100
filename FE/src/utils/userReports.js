const REPORT_KEY = "miniSocialUserReports";
const POST_REPORT_KEY = "miniSocialReports";
const POST_REPORT_EVENT = "miniSocialReportsUpdated";

export const USER_REPORT_REASONS = [
    "Spam",
    "Quấy rối",
    "Tài khoản giả mạo",
    "Nội dung không phù hợp",
    "Khác",
];

export function readUserReports() {
    try {
        const data = JSON.parse(localStorage.getItem(REPORT_KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

export function reportUser({ reporterId, targetId, reason, note = "" }) {
    const cleanReason = String(reason || "").trim();

    if (
        reporterId == null ||
        targetId == null ||
        String(reporterId) === String(targetId) ||
        !cleanReason
    ) {
        return false;
    }

    const reports = readUserReports();
    const pending = reports.some(
        (item) =>
            String(item.reporterId) === String(reporterId) &&
            String(item.targetId) === String(targetId) &&
            item.status === "pending",
    );

    if (pending) {
        return "pending";
    }

    const next = [
        {
            id: crypto.randomUUID(),
            reporterId: String(reporterId),
            targetId: String(targetId),
            reason: cleanReason,
            note: String(note || "").trim(),
            status: "pending",
            createdAt: new Date().toISOString(),
        },
        ...reports,
    ];

    try {
        localStorage.setItem(REPORT_KEY, JSON.stringify(next));
        return true;
    } catch {
        return false;
    }
}

export function reportPost({ reporter, post, reason, detail = "" }) {
    const cleanReason = String(reason || "").trim();

    if (!reporter || !post || !cleanReason) {
        return false;
    }

    if (String(post.authorId) === String(reporter.id)) {
        return false;
    }

    let reports = [];

    try {
        const parsed = JSON.parse(localStorage.getItem(POST_REPORT_KEY) || "[]");
        reports = Array.isArray(parsed) ? parsed : [];
    } catch {
        reports = [];
    }

    const pending = reports.some(
        (item) =>
            String(item.postId) === String(post.id) &&
            String(item.reporterId) === String(reporter.id) &&
            item.status === "pending",
    );

    if (pending) {
        return "pending";
    }

    const images = Array.isArray(post.media)
        ? post.media
              .filter((item) => item && item.type !== "video" && item.src)
              .map((item) => item.src)
        : Array.isArray(post.images)
          ? post.images
          : post.image
            ? [post.image]
            : [];

    const newReport = {
        id: crypto.randomUUID(),
        postId: post.id,
        postAuthorId: post.authorId ?? null,
        postAuthor: post.author || "Người dùng",
        postContent: post.content || "",
        postImage: images[0] || "",
        postImages: images,
        postPrivacy: post.privacy || "public",
        isShared: Boolean(post.isShared),
        originalPostId: post.isShared ? post.originalPost?.id ?? null : null,
        reporterId: reporter.id,
        reporter: reporter.fullName,
        reporterUsername: reporter.username,
        reason: cleanReason,
        detail: String(detail || "").trim(),
        status: "pending",
        createdAt: new Date().toISOString(),
        processedAt: null,
        processedById: null,
        processedBy: null,
        action: null,
    };

    try {
        localStorage.setItem(
            POST_REPORT_KEY,
            JSON.stringify([newReport, ...reports]),
        );
        window.dispatchEvent(new Event(POST_REPORT_EVENT));
        return true;
    } catch {
        return false;
    }
}
