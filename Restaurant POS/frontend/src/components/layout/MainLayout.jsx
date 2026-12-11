
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

import "./MainLayout.css";

function MainLayout({ title = "Dashboard" }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
                    title={title}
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
