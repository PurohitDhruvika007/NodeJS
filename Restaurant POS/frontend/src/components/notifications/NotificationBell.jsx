
import { useState } from "react";
import {
    FaBell,
    FaCheckCircle
} from "react-icons/fa";

import "./NotificationBell.css";

function NotificationBell({
    notifications = [],
    onNotificationClick,
    onViewAll
}) {
    const [isOpen, setIsOpen] = useState(false);

    const unreadCount = notifications.filter(
        (notification) => !notification.isRead
    ).length;

    const displayedNotifications = notifications.slice(0, 5);

    const handleNotificationClick = (notification) => {
        if (onNotificationClick) {
            onNotificationClick(notification);
        }

        setIsOpen(false);
    };

    return (
        <div className="notification-wrapper">
            <button
                type="button"
                className="notification-bell-button"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={isOpen}
                aria-haspopup="true"
            >
                <FaBell />

                {unreadCount > 0 && (
                    <span className="notification-count">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="notification-dropdown">
                    <div className="notification-dropdown-header">
                        <h3>Notifications</h3>

                        {unreadCount > 0 && (
                            <span>{unreadCount} unread</span>
                        )}
                    </div>

                    <div className="notification-list">
                        {displayedNotifications.length > 0 ? (
                            displayedNotifications.map((notification) => (
                                <button
                                    type="button"
                                    key={notification._id || notification.id}
                                    className={`notification-item ${!notification.isRead ? "unread" : ""
                                        }`}
                                    onClick={() =>
                                        handleNotificationClick(notification)
                                    }
                                >
                                    <div className="notification-item-icon">
                                        <FaCheckCircle />
                                    </div>

                                    <div className="notification-item-content">
                                        <strong>
                                            {notification.title}
                                        </strong>

                                        <p>{notification.message}</p>

                                        {notification.createdAt && (
                                            <small>
                                                {new Date(
                                                    notification.createdAt
                                                ).toLocaleString()}
                                            </small>
                                        )}
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="notification-empty">
                                <FaBell />
                                <p>No notifications yet</p>
                            </div>
                        )}
                    </div>

                    {onViewAll && (
                        <button
                            type="button"
                            className="notification-view-all"
                            onClick={() => {
                                setIsOpen(false);
                                onViewAll();
                            }}
                        >
                            View All Notifications
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default NotificationBell;
