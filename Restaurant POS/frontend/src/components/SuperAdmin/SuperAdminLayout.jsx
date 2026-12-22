
import { useState } from "react";
import { Outlet } from "react-router-dom";

import SuperAdminSidebar from "./SuperAdminSidebar";
import SuperAdminHeader from "./SuperAdminHeader";

import "./SuperAdminLayout.css";

const SuperAdminLayout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const closeSidebar = () => {
        setIsSidebarOpen(false);
    };

    return (
        <div className="super-admin-layout">

            <SuperAdminSidebar
                isOpen={isSidebarOpen}
                onClose={closeSidebar}
            />

            <div className="super-admin-main">

                <SuperAdminHeader
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                <main className="super-admin-content">
                    <Outlet />
                </main>

            </div>
        </div>
    );
};

export default SuperAdminLayout;
