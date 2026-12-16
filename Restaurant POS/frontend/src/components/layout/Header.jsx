
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaBars,
    FaSignOutAlt,
    FaUserCircle,
    FaUser
} from "react-icons/fa";

import { logoutUser } from "../../redux/slices/authSlice";
import NotificationBell from "../notifications/NotificationBell";

import { USER_ROLES } from "../../utils/constants";

import "./Header.css";

function Header({ title = "Dashboard", onMenuClick }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user, isLoggingOut } = useSelector(
        (state) => state.auth
    );

    const isManager = user?.role === USER_ROLES.MANAGER;
    const isKitchen = user?.role === USER_ROLES.KITCHEN;

    const profilePath = isManager
        ? "/manager/profile"
        : isKitchen
            ? "/kitchen/profile"
            : "/employee/profile";

    const notificationsPath = isManager
        ? "/manager/notifications"
        : isKitchen
            ? "/kitchen/notifications"
            : "/employee/notifications";

    const handleLogout = async () => {
        if (isLoggingOut) return;

        try {
            await dispatch(logoutUser()).unwrap();
            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <header className="app-header">
            <div className="header-left-section">
                <button
                    type="button"
                    className="header-menu-button"
                    onClick={onMenuClick}
                    aria-label="Open navigation menu"
                >
                    <FaBars />
                </button>

                <div className="header-page-info">
                    <h1>{title}</h1>
                    <p>Welcome to Signature POS</p>
                </div>
            </div>

            <div className="header-user-section">
                <NotificationBell
                    onViewAll={() => navigate(notificationsPath)}
                />

                <button
                    type="button"
                    className="header-profile-button"
                    onClick={() => navigate(profilePath)}
                    title="My Profile"
                    aria-label="My Profile"
                >
                    <FaUser />
                    <span>My Profile</span>
                </button>

                <div className="header-user-info">
                    <FaUserCircle className="header-user-icon" />

                    <div className="header-user-details">
                        <span className="header-user-name">
                            {user?.name || "User"}
                        </span>

                        <span className="header-user-role">
                            {user?.role || ""}
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    className="header-logout-button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    aria-label="Logout"
                >
                    <FaSignOutAlt />
                    <span>
                        {isLoggingOut ? "Logging out..." : "Logout"}
                    </span>
                </button>
            </div>
        </header>
    );
}

export default Header;
