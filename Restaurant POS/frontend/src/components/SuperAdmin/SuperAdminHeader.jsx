
import { useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
    Menu,
    Bell,
    LogOut,
    UserRound,
} from "lucide-react";

import { superAdminLogout } from "../../redux/slices/superAdminAuthSlice";
import { fetchSuperAdminUnreadCount } from "../../redux/slices/superAdminNotificationSlice";

import "./SuperAdminHeader.css";

const SuperAdminHeader = ({ onMenuClick }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { superAdmin } = useSelector(
        (state) => state.superAdminAuth
    );

    const { unreadCount = 0 } = useSelector(
        (state) => state.superAdminNotifications
    );

    useEffect(() => {
        dispatch(fetchSuperAdminUnreadCount());
    }, [dispatch]);

    const handleLogout = useCallback(async () => {
        try {
            await dispatch(superAdminLogout()).unwrap();
            navigate("/super-admin/login", { replace: true });
        } catch (error) {
            console.error("Super Admin logout failed:", error);
        }
    }, [dispatch, navigate]);

    useEffect(() => {
        const handleSidebarLogout = () => {
            handleLogout();
        };

        window.addEventListener(
            "super-admin-logout",
            handleSidebarLogout
        );

        return () => {
            window.removeEventListener(
                "super-admin-logout",
                handleSidebarLogout
            );
        };
    }, [handleLogout]);

    const adminName =
        superAdmin?.name ||
        superAdmin?.fullName ||
        "Super Admin";

    return (
        <header className="super-admin-header">
            <div className="super-admin-header-left">
                <button
                    type="button"
                    className="super-admin-menu-button"
                    onClick={onMenuClick}
                    aria-label="Open sidebar"
                >
                    <Menu size={22} />
                </button>

                <div className="super-admin-header-welcome">
                    <h3>Welcome back!</h3>
                    <p>Manage your restaurant platform</p>
                </div>
            </div>

            <div className="super-admin-header-right">
                <Link
                    to="/super-admin/notifications"
                    className="super-admin-header-icon super-admin-notification-link"
                    aria-label={`Notifications, ${unreadCount} unread`}
                >
                    <Bell size={19} />

                    {unreadCount > 0 && (
                        <span className="super-admin-notification-badge">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Link>

                <div className="super-admin-header-divider"></div>

                <Link
                    to="/super-admin/profile"
                    className="super-admin-header-profile"
                >
                    <div className="super-admin-profile-avatar">
                        <UserRound size={19} />
                    </div>

                    <div className="super-admin-profile-info">
                        <strong>{adminName}</strong>
                        <span>Super Admin</span>
                    </div>
                </Link>

                <button
                    type="button"
                    className="super-admin-header-logout"
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                >
                    <LogOut size={19} />
                </button>
            </div>
        </header>
    );
};

export default SuperAdminHeader;
