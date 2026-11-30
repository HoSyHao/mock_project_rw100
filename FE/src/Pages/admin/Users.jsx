import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate } from "react-router-dom";
import {
    ACCOUNT_EVENT,
    getAccountById,
    getCurrentAccount,
    isAdmin,
    logoutMockAccount,
} from "../../utils/mockAccounts";
import {
    ADMIN_USER_EVENT,
    activateUser,
    listAdminUsers,
    readAuditLogs,
    suspendUser,
    warnUser,
} from "../../utils/adminUsers";

const ACTION_LABELS = {
    SUSPENDED: "Khóa tài khoản",
    ACTIVATED: "Mở khóa",
    WARNED: "Cảnh báo",
};

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function Users() {
    const [currentAdmin, setCurrentAdmin] = useState(getCurrentAccount);
    const [query, setQuery] = useState("");
    const [role, setRole] = useState("");
    const [active, setActive] = useState("");
    const [actionFilter, setActionFilter] = useState("");
    const [version, setVersion] = useState(0);
    const [pending, setPending] = useState(null);
    const [reason, setReason] = useState("");

    useEffect(() => {
        const refresh = () => {
            setCurrentAdmin(getCurrentAccount());
            setVersion((current) => current + 1);
        };

        const events = [ADMIN_USER_EVENT, ACCOUNT_EVENT, "storage", "focus"];
        events.forEach((event) => window.addEventListener(event, refresh));

        return () => {
            events.forEach((event) => window.removeEventListener(event, refresh));
        };
    }, []);

    const users = useMemo(
        () => listAdminUsers({ query, role, active }),
        [query, role, active, version],
    );
    const logs = useMemo(() => readAuditLogs(), [version]);

    if (!currentAdmin) {
        return <Navigate to="/login" replace />;
    }

    if (!isAdmin(currentAdmin)) {
        return <Navigate to="/feed" replace />;
    }

    const visibleLogs = logs.filter(
        (log) => !actionFilter || log.action === actionFilter,
    );
    const activeCount = users.filter((user) => user.isActive).length;

    const openAction = (user, action) => {
        setPending({ user, action });
        setReason("");
    };

    const submitAction = (event) => {
        event.preventDefault();

        if (!pending) return;

        const runner =
            pending.action === "suspend"
                ? suspendUser
                : pending.action === "activate"
                  ? activateUser
                  : warnUser;
        const result = runner(pending.user.id, reason);

        if (!result.ok) {
            setPending(null);
            setReason("");
            alert(result.message);
            return;
        }

        setPending(null);
        setReason("");
        setVersion((current) => current + 1);
    };

    const handleLogout = () => {
        if (!window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) return;

        logoutMockAccount();
        window.location.replace("/login");
    };

    return (
        <div className="admin-reports-page">
            <header className="admin-reports-header">
                <div className="admin-heading">
                    <span className="admin-brand">🦋 MSN ADMIN</span>
                    <h1>Quản lý người dùng</h1>
                    <p>
                        Tìm tài khoản, khóa hoặc mở khóa, và gửi cảnh báo kèm lý do.
                    </p>
                    <nav className="admin-nav">
                        <NavLink to="/admin/reports">Báo cáo</NavLink>
                        <NavLink to="/admin/users">Người dùng</NavLink>
                    </nav>
                </div>
                <div className="admin-header-right">
                    <div className="admin-account-info">
                        <div className="admin-account-avatar">🛡️</div>
                        <div>
                            <strong>{currentAdmin.fullName}</strong>
                            <small>{currentAdmin.email}</small>
                            <span className="admin-role-label">ADMIN</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="admin-logout-button"
                        onClick={handleLogout}
                    >
                        🚪 Đăng xuất
                    </button>
                </div>
            </header>

            <div className="report-statistics">
                <div className="report-stat-card">
                    <span>Kết quả</span>
                    <strong>{users.length}</strong>
                </div>
                <div className="report-stat-card resolved">
                    <span>Đang hoạt động</span>
                    <strong>{activeCount}</strong>
                </div>
                <div className="report-stat-card rejected">
                    <span>Đã khóa</span>
                    <strong>{users.length - activeCount}</strong>
                </div>
            </div>

            <div className="report-toolbar">
                <input
                    type="search"
                    placeholder="Tìm tên, username hoặc email..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
                <select
                    aria-label="Lọc vai trò"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                >
                    <option value="">Mọi vai trò</option>
                    <option value="USER">Người dùng</option>
                    <option value="ADMIN">Quản trị viên</option>
                </select>
                <select
                    aria-label="Lọc trạng thái"
                    value={active}
                    onChange={(event) => setActive(event.target.value)}
                >
                    <option value="">Mọi trạng thái</option>
                    <option value="active">Đang hoạt động</option>
                    <option value="locked">Đã khóa</option>
                </select>
            </div>

            <div className="admin-user-table-wrap">
                <table className="admin-user-table">
                    <thead>
                        <tr>
                            <th>Người dùng</th>
                            <th>Vai trò</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => {
                            const manageable =
                                user.role !== "ADMIN" &&
                                String(user.id) !== String(currentAdmin.id);

                            return (
                                <tr key={user.id}>
                                    <td>
                                        <strong>{user.fullName}</strong>
                                        <small>
                                            @{user.username} · {user.email}
                                        </small>
                                    </td>
                                    <td>{user.role === "ADMIN" ? "ADMIN" : "USER"}</td>
                                    <td>
                                        <span
                                            className={
                                                user.isActive
                                                    ? "admin-user-status active"
                                                    : "admin-user-status locked"
                                            }
                                        >
                                            {user.isActive ? "Đang hoạt động" : "Đã khóa"}
                                        </span>
                                    </td>
                                    <td className="admin-user-actions">
                                        {manageable && user.isActive && (
                                            <button
                                                type="button"
                                                onClick={() => openAction(user, "suspend")}
                                            >
                                                Khóa
                                            </button>
                                        )}
                                        {manageable && !user.isActive && (
                                            <button
                                                type="button"
                                                onClick={() => openAction(user, "activate")}
                                            >
                                                Mở khóa
                                            </button>
                                        )}
                                        {manageable && (
                                            <button
                                                type="button"
                                                onClick={() => openAction(user, "warn")}
                                            >
                                                Cảnh báo
                                            </button>
                                        )}
                                        {!manageable && <span>Không quản lý</span>}
                                    </td>
                                </tr>
                            );
                        })}
                        {users.length === 0 && (
                            <tr>
                                <td colSpan={4}>Không tìm thấy người dùng.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <section className="admin-audit">
                <div className="admin-audit-heading">
                    <h2>Nhật ký quản trị</h2>
                    <select
                        aria-label="Lọc nhật ký"
                        value={actionFilter}
                        onChange={(event) => setActionFilter(event.target.value)}
                    >
                        <option value="">Mọi hành động</option>
                        <option value="SUSPENDED">Khóa tài khoản</option>
                        <option value="ACTIVATED">Mở khóa</option>
                        <option value="WARNED">Cảnh báo</option>
                    </select>
                </div>
                {visibleLogs.length === 0 ? (
                    <p>Chưa có thao tác nào.</p>
                ) : (
                    <ul>
                        {visibleLogs.map((log) => {
                            const actor = getAccountById(log.actorId);
                            const target = getAccountById(log.targetUserId);

                            return (
                                <li key={log.id}>
                                    <strong>{ACTION_LABELS[log.action] || log.action}</strong>
                                    <span>
                                        {actor?.fullName || "Admin"} →{" "}
                                        {target?.fullName || "Người dùng"} · {log.reason}
                                    </span>
                                    <small>{formatDate(log.createdAt)}</small>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            {pending && (
                <div
                    className="profile-report-overlay"
                    onClick={() => setPending(null)}
                >
                    <form
                        className="profile-report-modal"
                        onClick={(event) => event.stopPropagation()}
                        onSubmit={submitAction}
                    >
                        <h2>
                            {pending.action === "suspend"
                                ? "Khóa tài khoản"
                                : pending.action === "activate"
                                  ? "Mở khóa tài khoản"
                                  : "Gửi cảnh báo"}
                        </h2>
                        <p>{pending.user.fullName}</p>
                        <label>
                            Lý do
                            <textarea
                                value={reason}
                                maxLength={450}
                                required
                                onChange={(event) => setReason(event.target.value)}
                            />
                        </label>
                        <div className="profile-report-actions">
                            <button type="button" onClick={() => setPending(null)}>
                                Hủy
                            </button>
                            <button type="submit">Xác nhận</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

export default Users;
