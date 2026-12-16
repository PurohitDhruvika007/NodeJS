
import { NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import {
    FaChartPie,
    FaUsers,
    FaLayerGroup,
    FaUtensils,
    FaChair,
    FaFileInvoice,
    FaCog,
    FaClipboardList
} from "react-icons/fa";

import {
    USER_ROLES,
    ROUTES,
    APP_CONFIG
} from "../../utils/constants";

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
        title: "Kitchen Management",
        path: ROUTES.MANAGER_KITCHEN,
        icon: FaClipboardList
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

const kitchenMenu = [
    {
        title: "Orders",
        path: ROUTES.KITCHEN_ORDERS,
        icon: FaUtensils
    }
];

function Sidebar({ isOpen = false, onClose }) {
    const location = useLocation();

    const { user } = useSelector(
        (state) => state.auth
    );

    const isManager = user?.role === USER_ROLES.MANAGER;
    const isEmployee = user?.role === USER_ROLES.EMPLOYEE;
    const isKitchen = user?.role === USER_ROLES.KITCHEN;

    const menuItems = isManager
        ? managerMenu
        : isEmployee
            ? employeeMenu
            : isKitchen
                ? kitchenMenu
                : [];

    const isMenuItemActive = (path) => {
        return (
            location.pathname === path ||
            location.pathname.startsWith(`${path}/`)
        );
    };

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
                className={`app-sidebar ${isOpen ? "sidebar-open" : ""
                    }`}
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

                <nav
                    className="sidebar-navigation"
                    aria-label="Main navigation"
                >
                    <span className="sidebar-section-title">
                        MAIN MENU
                    </span>

                    <div className="sidebar-menu">
                        {menuItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = isMenuItemActive(item.path);

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end
                                    onClick={onClose}
                                    aria-current={
                                        isActive ? "page" : undefined
                                    }
                                    className={`sidebar-link ${isActive ? "active" : ""
                                        }`}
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
