
import { useEffect, useState } from "react";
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

import {
    USER_ROLES,
    APP_CONFIG,
    ROUTES
} from "../../utils/constants";

import restaurantSettingsService from "../../services/restaurantSettingsService";

import "./Header.css";

function Header({ title = "Dashboard", onMenuClick }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user, isLoggingOut } = useSelector(
        (state) => state.auth
    );

    const [restaurantName, setRestaurantName] = useState(
        APP_CONFIG.NAME
    );

    const isManager = user?.role === USER_ROLES.MANAGER;
    const isKitchen = user?.role === USER_ROLES.KITCHEN;

    const profilePath = isManager
        ? "/manager/profile"
        : isKitchen
            ? ROUTES.KITCHEN_PROFILE
            : "/employee/profile";

    const notificationsPath = isManager
        ? "/manager/notifications"
        : isKitchen
            ? ROUTES.KITCHEN_NOTIFICATIONS
            : "/employee/notifications";

    useEffect(() => {
        let isMounted = true;

        const loadRestaurantSettings = async () => {
            try {
                const settings =
                    await restaurantSettingsService.getRestaurantSettings();

                if (!isMounted) return;

                const name = settings?.name?.trim();

                setRestaurantName(name || APP_CONFIG.NAME);
            } catch (error) {
                if (!isMounted) return;

                console.error(
                    "Unable to load restaurant branding:",
                    error
                );

                setRestaurantName(APP_CONFIG.NAME);
            }
        };

        if (user) {
            loadRestaurantSettings();
        }

        return () => {
            isMounted = false;
        };
    }, [user]);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        try {
            await dispatch(logoutUser()).unwrap();

            navigate(ROUTES.LOGIN, {
                replace: true
            });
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

                    <p>
                        Welcome to {restaurantName}
                    </p>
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
                        {isLoggingOut
                            ? "Logging out..."
                            : "Logout"}
                    </span>
                </button>
            </div>
        </header>
    );
}

export default Header;
