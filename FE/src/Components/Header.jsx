import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { toUserView } from "../api/adapters";

import {
  getUnreadCount,
  UPDATE_EVENT as NOTIFICATION_EVENT,
} from "../Pages/notification/notificationUtils";
const PROFILE_EVENT = "miniSocialProfileUpdated";

// LẤY MÀU AVATAR THEO TÀI KHOẢN
function getAvatarStyle(user) {
  const colors = {
    blue: "#1877f2",
    green: "#16a34a",
    orange: "#ea9233",
    purple: "#9063cd",
    pink: "#d94e88",
  };

  return {
    background: colors[user?.color] || "#1877f2",
    color: "#ffffff",
  };
}

// LẤY CHỮ CÁI ĐẠI DIỆN
function getAvatarLetter(name) {
  return (
    String(name || "U")
      .trim()
      .split(/\s+/)
      .pop()
      ?.charAt(0)
      .toUpperCase() || "U"
  );
}

function Header() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const currentAccount = toUserView(user) || { fullName: "", email: "", avatar: "" };

  const [unreadCount, setUnreadCount] = useState(0);

  const [searchText, setSearchText] = useState("");

  const profile = currentAccount;

  const [showAccountMenu, setShowAccountMenu] =
    useState(false);

  const accountMenuRef = useRef(null);

  // TÌM KIẾM NGƯỜI DÙNG
  const handleSearch = (event) => {
    if (event.key === "Enter" && searchText.trim()) {
      navigate(
        `/search-users?q=${encodeURIComponent(
          searchText.trim()
        )}`
      );

      setShowAccountMenu(false);
    }
  };

  // ĐỒNG BỘ TÀI KHOẢN VÀ HỒ SƠ
  useEffect(() => {
    const refreshData = () => {
      getUnreadCount().then(setUnreadCount).catch(() => setUnreadCount(0));
    };

    refreshData();

    const events = [
      PROFILE_EVENT,
      NOTIFICATION_EVENT,
      "focus",
    ];

    events.forEach((event) => {
      window.addEventListener(event, refreshData);
    });

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, refreshData);
      });
    };
  }, []);

  // ĐÓNG MENU KHI CLICK BÊN NGOÀI
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setShowAccountMenu(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  const handleLogout = async () => {
    const confirmed = window.confirm("Bạn có chắc chắn muốn đăng xuất không?");

    if (!confirmed) return;

    try {
      await logout();

      setShowAccountMenu(false);

      navigate("/login", {
        replace: true,
      });
    } catch {
      alert("Không thể đăng xuất. Vui lòng thử lại!");
    }
  };

  // HIỂN THỊ AVATAR
  const renderAvatar = (user) => {
    if (user.avatar) {
      return (
        <img
          src={user.avatar}
          alt={user.fullName || "Ảnh đại diện"}
        />
      );
    }

    return getAvatarLetter(user.fullName);
  };

  // CHỈ HIỂN THỊ HEADER CHO USER
if (currentAccount.role !== "USER") {
  return null;
}

  return (
    <header className="facebook-topbar">

      {/* BÊN TRÁI: LOGO VÀ TÌM KIẾM */}
      <div className="topbar-left">
        <Link
          to="/feed"
          className="facebook-logo msn-logo"
        >
          <span className="msn-butterfly">🦋</span>
          <span>MSN</span>
        </Link>

        <input
          type="search"
          className="topbar-search"
          placeholder="Tìm kiếm trên MSN"
          value={searchText}
          onChange={(event) =>
            setSearchText(event.target.value)
          }
          onKeyDown={handleSearch}
          aria-label="Tìm kiếm trên MSN"
        />
      </div>

      {/* Ở GIỮA: ĐIỀU HƯỚNG */}
      <nav className="topbar-center">

        <NavLink
          to="/feed"
          end
          className={({ isActive }) =>
            `topbar-item${isActive ? " active" : ""}`
          }
          title="Trang chủ"
        >
          🏠
        </NavLink>

        <NavLink
          to="/search-users"
          className={({ isActive }) =>
            `topbar-item${isActive ? " active" : ""}`
          }
          title="Bạn bè"
        >
          👥
        </NavLink>

        <NavLink
          to="/saved-posts"
          className={({ isActive }) =>
            `topbar-item${isActive ? " active" : ""}`
          }
          title="Bài viết đã lưu"
        >
          📰
        </NavLink>

      </nav>

      {/* BÊN PHẢI */}
      <div className="topbar-right">

        {/* TIN NHẮN */}
        <Link
          to="/messages"
          className="topbar-message"
          title="Tin nhắn"
          aria-label="Mở tin nhắn"
        >
          💬
        </Link>

        {/* THÔNG BÁO */}
        <Link
          to="/notifications"
          className="topbar-notification"
          title="Thông báo"
          aria-label="Mở thông báo"
        >
          🔔

          {unreadCount > 0 && (
            <span className="topbar-notification-count">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        {/* MENU TÀI KHOẢN */}
        <div
          className="topbar-account-wrapper"
          ref={accountMenuRef}
        >

          {/* AVATAR */}
          <button
            type="button"
            className="topbar-avatar topbar-account-trigger"
            style={getAvatarStyle(profile)}
            title={profile.fullName}
            aria-label="Mở menu tài khoản"
            aria-expanded={showAccountMenu}
            aria-controls="topbar-account-menu"
            onClick={() =>
              setShowAccountMenu((previous) => !previous)
            }
          >
            {renderAvatar(profile)}
          </button>

          {/* DROPDOWN TÀI KHOẢN */}
          {showAccountMenu && (
            <div
              className="topbar-account-menu"
              id="topbar-account-menu"
            >

              {/* TÀI KHOẢN HIỆN TẠI */}
              <Link
                to="/profile"
                className="account-menu-current"
                onClick={() => setShowAccountMenu(false)}
              >
                <div
  className="account-menu-avatar large"
  style={getAvatarStyle(profile)}
>
  {renderAvatar(profile)}
</div>

                <div className="account-menu-user-info">
                  <strong>{profile.fullName}</strong>
                  <small>{currentAccount.email}</small>
                  <span className="account-role-label">
  {currentAccount.role === "ADMIN"
    ? "Quản trị viên · ADMIN"
    : "Người dùng · USER"}
</span>
                </div>
              </Link>

              <div className="account-menu-divider" />

              {/* TRANG CÁ NHÂN */}
              <Link
                to="/profile"
                className="account-menu-item"
                onClick={() => setShowAccountMenu(false)}
              >
                <span className="account-menu-icon">
                  👤
                </span>
                <span>Trang cá nhân</span>
              </Link>

              {/* CHỈNH SỬA THÔNG TIN */}
              <Link
                to="/profile/edit"
                className="account-menu-item"
                onClick={() => setShowAccountMenu(false)}
              >
                <span className="account-menu-icon">
                  ✏️
                </span>
                <span>Chỉnh sửa thông tin</span>
              </Link>

              {/* ĐỔI MẬT KHẨU */}
              <Link
                to="/change-password"
                className="account-menu-item"
                onClick={() => setShowAccountMenu(false)}
              >
                <span className="account-menu-icon">
                  🔒
                </span>
                <span>Đổi mật khẩu</span>
              </Link>

              {/* NGƯỜI DÙNG ĐÃ CHẶN */}
              <Link
                to="/blocked-users"
                className="account-menu-item"
                onClick={() => setShowAccountMenu(false)}
              >
                <span className="account-menu-icon">
                  🚫
                </span>
                <span>Người dùng đã chặn</span>
              </Link>

              <div className="account-menu-divider" />

              {/* ĐĂNG XUẤT */}
              <button
                type="button"
                className="account-menu-item account-logout"
                onClick={handleLogout}
              >
                <span className="account-menu-icon">
                  🚪
                </span>

                <span>Đăng xuất</span>
              </button>

              <p className="account-menu-note">
                MiniSocial · Phiên đăng nhập bảo mật
              </p>

            </div>
          )}

        </div>
      </div>
    </header>
  );
}

export default Header;
