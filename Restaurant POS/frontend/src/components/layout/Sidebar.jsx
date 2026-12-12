
import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import {
    FaChartPie,
    FaUsers,
    FaLayerGroup,
    FaUtensils,
    FaChair,
    FaFileInvoice,
    FaCog
} from "react-icons/fa";

import { USER_ROLES, ROUTES, APP_CONFIG } from "../../utils/constants";

import "./Sidebar.css";

const managerMenu = [
    {
        title: "Dashboard",
        path: ROUTES.MANAGER_DASHBOARD,
        icon: FaChartPie
    },
    {
        title: "Employees",
        path: "/manager/employees",
        icon: FaUsers
    },
    {
        title: "Categories",
        path: "/manager/categories",
        icon: FaLayerGroup
    },
    {
        title: "Dishes",
        path: "/manager/dishes",
        icon: FaUtensils
    },
    {
        title: "Tables",
        path: "/manager/tables",
        icon: FaChair
    },
    {
        title: "Invoices",
        path: "/manager/invoices",
        icon: FaFileInvoice
    },
    {
        title: "Settings",
        path: "/manager/settings",
        icon: FaCog
    }
];

const employeeMenu = [
    {
        title: "Dashboard",
        path: ROUTES.EMPLOYEE_DASHBOARD,
        icon: FaChartPie
    },
    {
        title: "Tables",
        path: "/employee/tables",
        icon: FaChair
    },
    {
        title: "Waiting List",
        path: "/employee/waiting-list",
        icon: FaUsers
    },
    {
        title: "Orders",
        path: "/employee/orders",
        icon: FaUtensils
    }
];

function Sidebar({ isOpen = false, onClose }) {
    const { user } = useSelector((state) => state.auth);

    const isManager = user?.role === USER_ROLES.MANAGER;
    const isEmployee = user?.role === USER_ROLES.EMPLOYEE;

    const menuItems = isManager
        ? managerMenu
        : isEmployee
            ? employeeMenu
            : [];

    return (
        <>
            {isOpen && (
                <button
                    type="button"
                    className="sidebar-overlay"
                    onClick={onClose}
                    aria-label="Close navigation menu"
                />
            )}

            <aside
                className={`app-sidebar ${isOpen ? "sidebar-open" : ""}`}
            >
                <div className="sidebar-brand">
                    <div className="sidebar-brand-icon">
                        S
                    </div>

                    <div className="sidebar-brand-content">
                        <h2>{APP_CONFIG.NAME}</h2>
                        <span>{APP_CONFIG.TAGLINE}</span>
                    </div>
                </div>

                <div className="sidebar-divider" />

                <nav className="sidebar-navigation">
                    <span className="sidebar-section-title">
                        MAIN MENU
                    </span>

                    <div className="sidebar-menu">
                        {menuItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end
                                    onClick={onClose}
                                    className={({ isActive }) =>
                                        `sidebar-link ${isActive ? "active" : ""
                                        }`
                                    }
                                >
                                    <Icon className="sidebar-link-icon" />
                                    <span>{item.title}</span>
                                </NavLink>
                            );
                        })}
                    </div>
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user-avatar">
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="sidebar-user-info">
                        <span className="sidebar-user-name">
                            {user?.name || "User"}
                        </span>

                        <span className="sidebar-user-role">
                            {user?.role || "Account"}
                        </span>
                    </div>
                </div>
            </aside>
        </>
    );
}

export default Sidebar;
