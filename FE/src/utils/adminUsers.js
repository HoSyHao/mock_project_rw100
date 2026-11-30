import {
    MOCK_ACCOUNTS,
    getAccountById,
    getCurrentAccount,
    isAdmin,
} from "./mockAccounts";
import { addNotification } from "../Pages/notification/notificationUtils";

export const STATUS_KEY = "miniSocialUserStatus";
export const AUDIT_KEY = "miniSocialAdminAudit";
export const ADMIN_USER_EVENT = "miniSocialAdminUsersUpdated";

const MAX_REASON = 450;

function readJson(key, fallback) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "");
        return parsed ?? fallback;
    } catch {
        return fallback;
    }
}

export function readUserStatus() {
    const saved = readJson(STATUS_KEY, {});
    return saved && typeof saved === "object" && !Array.isArray(saved)
        ? saved
        : {};
}

export function readAuditLogs() {
    const saved = readJson(AUDIT_KEY, []);
    return Array.isArray(saved) ? saved : [];
}

function persist(status, logs) {
    localStorage.setItem(STATUS_KEY, JSON.stringify(status));
    localStorage.setItem(AUDIT_KEY, JSON.stringify(logs));
    window.dispatchEvent(new Event(ADMIN_USER_EVENT));
}

export function isUserActive(accountId) {
    return readUserStatus()[String(accountId)]?.isActive !== false;
}

export function listAdminUsers({ query = "", role = "", active = "" } = {}) {
    const keyword = normalize(query);

    return MOCK_ACCOUNTS.filter((account) => {
        if (role && account.role !== role) return false;

        const enabled = isUserActive(account.id);
        if (active === "active" && !enabled) return false;
        if (active === "locked" && enabled) return false;

        if (!keyword) return true;

        return [account.fullName, account.username, account.email]
            .map(normalize)
            .some((value) => value.includes(keyword));
    }).map((account) => ({
        ...account,
        isActive: isUserActive(account.id),
        isEmailVerified: true,
    }));
}

function requireAdmin() {
    const actor = getCurrentAccount();

    if (!isAdmin(actor)) {
        return { ok: false, message: "Bạn không có quyền quản trị!" };
    }

    return { ok: true, actor };
}

function validateTarget(actor, userId) {
    const target = getAccountById(userId);

    if (!target) {
        return { ok: false, message: "Người dùng không tồn tại." };
    }

    if (String(actor.id) === String(target.id)) {
        return {
            ok: false,
            message: "Không thể thực hiện thao tác này với tài khoản hiện tại.",
        };
    }

    if (target.role === "ADMIN") {
        return {
            ok: false,
            message: "Không thể quản lý tài khoản quản trị viên khác.",
        };
    }

    return { ok: true, target };
}

function cleanReason(reason) {
    const value = String(reason || "").trim();

    if (!value) {
        return { ok: false, message: "Lý do không được để trống." };
    }

    if (value.length > MAX_REASON) {
        return { ok: false, message: "Lý do tối đa 450 ký tự." };
    }

    return { ok: true, reason: value };
}

function record(actor, target, action, reason) {
    const logs = readAuditLogs();
    const entry = {
        id: crypto.randomUUID(),
        actorId: actor.id,
        targetUserId: target.id,
        action,
        reason,
        createdAt: new Date().toISOString(),
    };

    persist(readUserStatus(), [entry, ...logs]);
    return entry;
}

export function suspendUser(userId, reason) {
    const admin = requireAdmin();
    if (!admin.ok) return admin;

    const targetCheck = validateTarget(admin.actor, userId);
    if (!targetCheck.ok) return targetCheck;

    const reasonCheck = cleanReason(reason);
    if (!reasonCheck.ok) return reasonCheck;

    if (!isUserActive(userId)) {
        return { ok: true };
    }

    const status = readUserStatus();
    status[String(userId)] = { isActive: false };
    const logs = readAuditLogs();
    const entry = {
        id: crypto.randomUUID(),
        actorId: admin.actor.id,
        targetUserId: targetCheck.target.id,
        action: "SUSPENDED",
        reason: reasonCheck.reason,
        createdAt: new Date().toISOString(),
    };
    persist(status, [entry, ...logs]);

    return { ok: true };
}

export function activateUser(userId, reason) {
    const admin = requireAdmin();
    if (!admin.ok) return admin;

    const targetCheck = validateTarget(admin.actor, userId);
    if (!targetCheck.ok) return targetCheck;

    const reasonCheck = cleanReason(reason);
    if (!reasonCheck.ok) return reasonCheck;

    if (isUserActive(userId)) {
        return { ok: true };
    }

    const status = readUserStatus();
    status[String(userId)] = { isActive: true };
    const logs = readAuditLogs();
    const entry = {
        id: crypto.randomUUID(),
        actorId: admin.actor.id,
        targetUserId: targetCheck.target.id,
        action: "ACTIVATED",
        reason: reasonCheck.reason,
        createdAt: new Date().toISOString(),
    };
    persist(status, [entry, ...logs]);

    return { ok: true };
}

export function warnUser(userId, reason) {
    const admin = requireAdmin();
    if (!admin.ok) return admin;

    const targetCheck = validateTarget(admin.actor, userId);
    if (!targetCheck.ok) return targetCheck;

    if (!isUserActive(userId)) {
        return {
            ok: false,
            message: "Không thể gửi cảnh báo cho tài khoản đang bị khóa.",
        };
    }

    const reasonCheck = cleanReason(reason);
    if (!reasonCheck.ok) return reasonCheck;

    record(admin.actor, targetCheck.target, "WARNED", reasonCheck.reason);
    addNotification({
        type: "admin_warning",
        senderId: admin.actor.id,
        receiverId: targetCheck.target.id,
        message: `Cảnh báo từ quản trị viên: ${reasonCheck.reason}`,
    });

    return { ok: true };
}

function normalize(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .trim();
}
