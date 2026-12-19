
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

import "./MainLayout.css";

const pageTitles = {
    "/manager/dashboard": "Manager Dashboard",
    "/employee/dashboard": "Employee Dashboard",

    "/manager/employees": "Employees",
    "/manager/categories": "Categories",
    "/manager/dishes": "Dishes",
    "/manager/advertisements": "Advertisements",
    "/manager/tables": "Tables",
    "/employee/tables": "Tables",
    "/manager/invoices": "Invoices",
    "/manager/settings": "Settings",
    "/manager/online-orders": "Online Orders",

    "/manager/notifications": "Notifications",
    "/employee/notifications": "Notifications",
    "/kitchen/notifications": "Notifications",

    "/manager/profile": "My Profile",
    "/employee/profile": "My Profile",
    "/kitchen/profile": "My Profile",

    "/employee/waiting-list": "Waiting List",
    "/employee/orders": "Orders",

    "/kitchen/orders": "Kitchen Orders"
};

function getPageTitle(pathname, defaultTitle) {
    if (pageTitles[pathname]) {
        return pageTitles[pathname];
    }

    if (pathname.startsWith("/manager/employees/")) {
        return "Employee Details";
    }

    if (pathname.startsWith("/manager/dishes/")) {
        return "Dish Details";
    }

    if (pathname.startsWith("/manager/tables/")) {
        return "Table Details";
    }

    if (pathname.startsWith("/manager/invoices/")) {
        return "Invoice Details";
    }

    if (pathname.startsWith("/employee/orders/")) {
        return pathname.endsWith("/create")
            ? "Create Order"
            : "Order Details";
    }

    if (pathname.startsWith("/manager/orders/")) {
        return pathname.endsWith("/create")
            ? "Create Order"
            : "Order Details";
    }

    return defaultTitle;
}

function MainLayout({ title = "Dashboard" }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const location = useLocation();

    const currentTitle = getPageTitle(
        location.pathname,
        title
    );

    const handleSidebarOpen = () => {
        setIsSidebarOpen(true);
    };

    const handleSidebarClose = () => {
        setIsSidebarOpen(false);
    };

    return (
        <div className="main-layout">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={handleSidebarClose}
            />

            <div className="main-layout-content">
                <Header
                    title={currentTitle}
                    onMenuClick={handleSidebarOpen}
                />

                <main className="main-page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default MainLayout;
