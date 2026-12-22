
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Store,
    CreditCard,
    Package,
    Receipt,
    Bell,
    Settings,
    LogOut,
    X
} from "lucide-react";

import "./SuperAdminSidebar.css";

const SuperAdminSidebar = ({ isOpen = true, onClose }) => {

    // Debug: Check whether sidebar component is rendering
    console.log("SUPER ADMIN SIDEBAR RENDERED", {
        isOpen,
        time: new Date().toLocaleTimeString()
    });

    const menuItems = [
        {
            label: "Dashboard",
            path: "/super-admin/dashboard",
            icon: LayoutDashboard
        },
        {
            label: "Restaurants",
            path: "/super-admin/restaurants",
            icon: Store
        },
        {
            label: "Subscription Plans",
            path: "/super-admin/subscription-plans",
            icon: Package
        },
        {
            label: "Subscriptions",
            path: "/super-admin/subscriptions",
            icon: CreditCard
        },
        {
            label: "Payments",
            path: "/super-admin/payments",
            icon: Receipt
        },
        {
            label: "Notifications",
            path: "/super-admin/notifications",
            icon: Bell
        }
    ];

    console.log("SUPER ADMIN MENU ITEMS:", menuItems.length);

    return (
        <>
            {isOpen && (
                <div
                    className="super-admin-sidebar-overlay"
                    onClick={onClose}
                />
            )}

            <aside
                className={`super-admin-sidebar ${isOpen ? "sidebar-open" : ""
                    }`}
            >
                <div className="super-admin-sidebar-brand">
                    <div className="super-admin-brand-icon">
                        <Store size={22} />
                    </div>

                    <div className="super-admin-brand-text">
                        <h2>RestroPro</h2>
                        <span>Super Admin Panel</span>
                    </div>

                    <button
                        type="button"
                        className="super-admin-sidebar-close"
                        onClick={onClose}
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="super-admin-sidebar-section">
                    <span className="super-admin-sidebar-heading">
                        MAIN MENU
                    </span>

                    <nav className="super-admin-sidebar-nav">
                        {menuItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={
                                        item.path === "/super-admin/dashboard"
                                    }
                                    className={({ isActive }) =>
                                        `super-admin-nav-link ${isActive ? "active" : ""
                                        }`
                                    }
                                    onClick={onClose}
                                >
                                    <Icon
                                        size={19}
                                        strokeWidth={1.8}
                                    />
                                    <span>{item.label}</span>
                                </NavLink>
                            );
                        })}
                    </nav>
                </div>

                <div className="super-admin-sidebar-bottom">
                    <NavLink
                        to="/super-admin/profile"
                        className={({ isActive }) =>
                            `super-admin-nav-link ${isActive ? "active" : ""
                            }`
                        }
                        onClick={onClose}
                    >
                        <Settings size={19} strokeWidth={1.8} />
                        <span>My Profile</span>
                    </NavLink>

                    <button
                        type="button"
                        className="super-admin-nav-link super-admin-sidebar-logout"
                        onClick={() => {
                            onClose?.();

                            window.dispatchEvent(
                                new CustomEvent("super-admin-logout")
                            );
                        }}
                    >
                        <LogOut size={19} strokeWidth={1.8} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default SuperAdminSidebar;
