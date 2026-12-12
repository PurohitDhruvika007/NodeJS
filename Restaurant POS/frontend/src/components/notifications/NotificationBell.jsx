
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaBell, FaRegBell } from "react-icons/fa";

import {
    fetchNotifications,
    fetchUnreadCount,
    markNotificationAsRead
} from "../../redux/slices/notificationSlice";

import "./NotificationBell.css";

const NotificationBell = ({ onViewAll }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);

    const {
        notifications = [],
        unreadCount = 0,
        isLoading = false
    } = useSelector((state) => state.notifications || {});

    useEffect(() => {
        dispatch(fetchNotifications({ limit: 5 }));
        dispatch(fetchUnreadCount());
    }, [dispatch]);

    const isUnread = (notification) =>
        !(notification.isRead ?? notification.read ?? false);

    const handleNotificationClick = async (notification) => {
        const notificationId = notification._id || notification.id;

        if (isUnread(notification) && notificationId) {
            await dispatch(
                markNotificationAsRead(notificationId)
            );
        }

        setIsOpen(false);

        if (notification.link) {
            navigate(notification.link);
        }
    };

    const handleViewAll = () => {
        setIsOpen(false);
        onViewAll?.();
    };

    const formatTime = (date) => {
        if (!date) return "";

        const notificationDate = new Date(date);

        if (Number.isNaN(notificationDate.getTime())) {
            return "";
        }

        return notificationDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className="notification-wrapper">
            <button
                type="button"
                className="notification-trigger"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-label="Notifications"
                aria-expanded={isOpen}
            >
                <FaBell />

                {unreadCount > 0 && (
                    <span className="notification-count">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <button
                        type="button"
                        className="notification-backdrop"
                        onClick={() => setIsOpen(false)}
                        aria-label="Close notifications"
                    />

                    <div className="notification-dropdown">
                        <div className="notification-dropdown-header">
                            <div>
                                <h6>Notifications</h6>
                                <span>
                                    {unreadCount} unread notifications
                                </span>
                            </div>

                            <button
                                type="button"
                                className="notification-close"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div className="notification-list">
                            {isLoading ? (
                                <div className="notification-empty">
                                    Loading notifications...
                                </div>
                            ) : notifications.length === 0 ? (
                                <div className="notification-empty">
                                    <FaRegBell />
                                    <p>No notifications yet</p>
                                </div>
                            ) : (
                                notifications.slice(0, 5).map((notification) => (
                                    <button
                                        type="button"
                                        key={notification._id || notification.id}
                                        className={`notification-item ${isUnread(notification) ? "unread" : ""
                                            }`}
                                        onClick={() =>
                                            handleNotificationClick(notification)
                                        }
                                    >
                                        <span className="notification-item-icon">
                                            <FaBell />
                                        </span>

                                        <span className="notification-item-content">
                                            <strong>
                                                {notification.title ||
                                                    notification.subject ||
                                                    "Notification"}
                                            </strong>

                                            <span className="notification-message">
                                                {notification.message ||
                                                    notification.description ||
                                                    ""}
                                            </span>

                                            <small>
                                                {formatTime(
                                                    notification.createdAt ||
                                                    notification.date
                                                )}
                                            </small>
                                        </span>

                                        {isUnread(notification) && (
                                            <span className="notification-unread-dot" />
                                        )}
                                    </button>
                                ))
                            )}
                        </div>

                        <div className="notification-dropdown-footer">
                            <button
                                type="button"
                                onClick={handleViewAll}
                            >
                                View All Notifications
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationBell;
