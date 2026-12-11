
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaBars,
    FaSignOutAlt,
    FaUserCircle
} from "react-icons/fa";

import { logoutUser } from "../../redux/slices/authSlice";
import NotificationBell from "../notifications/NotificationBell";

import "./Header.css";

function Header({ title = "Dashboard", onMenuClick }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user, isLoading } = useSelector(
        (state) => state.auth
    );

    const handleLogout = async () => {
        await dispatch(logoutUser());
        navigate("/login", { replace: true });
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
                <NotificationBell notifications={[]} />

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
                    disabled={isLoading}
                    aria-label="Logout"
                >
                    <FaSignOutAlt />
                    <span>Logout</span>
                </button>
            </div>
        </header>
    );
}

export default Header;
