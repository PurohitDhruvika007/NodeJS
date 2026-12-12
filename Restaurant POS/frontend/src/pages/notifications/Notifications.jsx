
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FaBell,
    FaCheck,
    FaCheckDouble,
    FaTrash,
    FaRegBell
} from "react-icons/fa";

import {
    fetchNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    resetNotificationStatus
} from "../../redux/slices/notificationSlice";

import "./Notifications.css";

function Notifications() {
    const dispatch = useDispatch();

    const {
        notifications = [],
        unreadCount = 0,
        isLoading = false,
        isUpdating = false,
        isError = false,
        message = ""
    } = useSelector((state) => state.notifications || {});

    useEffect(() => {
        dispatch(fetchNotifications());

        return () => {
            dispatch(resetNotificationStatus());
        };
    }, [dispatch]);

    const handleMarkAsRead = (notification) => {
        const id = notification._id || notification.id;

        if (id && !notification.isRead && !isUpdating) {
            dispatch(markNotificationAsRead(id));
        }
    };

    const handleMarkAllAsRead = () => {
        if (unreadCount > 0 && !isUpdating) {
            dispatch(markAllNotificationsAsRead());
        }
    };

    const handleDelete = (notification) => {
        const id = notification._id || notification.id;

        if (id) {
            dispatch(deleteNotification(id));
        }
    };

    const handleRetry = () => {
        dispatch(resetNotificationStatus());
        dispatch(fetchNotifications());
    };

    const formatDate = (date) => {
        if (!date) return "Recently";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Recently";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const readCount = Math.max(
        0,
        notifications.length - unreadCount
    );

    return (
        <div className="notifications-page">
            <div className="notifications-page-header">
                <div>
                    <h2>Notifications</h2>
                    <p>
                        Stay updated with your restaurant activities.
                    </p>
                </div>

                <button
                    type="button"
                    className="notifications-mark-all"
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0 || isUpdating}
                >
                    <FaCheckDouble />
                    {isUpdating ? "Please wait..." : "Mark All as Read"}
                </button>
            </div>

            <div className="notifications-summary">
                <div className="notification-summary-card">
                    <div className="notification-summary-icon">
                        <FaBell />
                    </div>

                    <div>
                        <span>Total Notifications</span>
                        <h3>{notifications.length}</h3>
                    </div>
                </div>

                <div className="notification-summary-card">
                    <div className="notification-summary-icon unread-icon">
                        <FaRegBell />
                    </div>

                    <div>
                        <span>Unread Notifications</span>
                        <h3>{unreadCount}</h3>
                    </div>
                </div>

                <div className="notification-summary-card">
                    <div className="notification-summary-icon read-icon">
                        <FaCheck />
                    </div>

                    <div>
                        <span>Read Notifications</span>
                        <h3>{readCount}</h3>
                    </div>
                </div>
            </div>

            <div className="notifications-content">
                <div className="notifications-content-header">
                    <div>
                        <h3>All Notifications</h3>
                        <span>
                            {notifications.length} notifications
                        </span>
                    </div>
                </div>

                {isLoading ? (
                    <div className="notifications-state">
                        <div className="notifications-loader" />
                        <p>Loading notifications...</p>
                    </div>
                ) : isError && notifications.length === 0 ? (
                    <div className="notifications-state error">
                        <FaBell />
                        <h3>Unable to Load Notifications</h3>
                        <p>
                            {message || "Something went wrong. Please try again."}
                        </p>

                        <button
                            type="button"
                            onClick={handleRetry}
                        >
                            Try Again
                        </button>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="notifications-state">
                        <FaRegBell />
                        <h3>No Notifications Yet</h3>
                        <p>
                            Your notifications will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="notifications-page-list">
                        {notifications.map((notification) => {
                            const id =
                                notification._id || notification.id;

                            return (
                                <div
                                    key={id}
                                    className={`notifications-page-item ${!notification.isRead ? "unread" : ""
                                        }`}
                                >
                                    <div className="notifications-page-icon">
                                        <FaBell />
                                    </div>

                                    <div className="notifications-page-details">
                                        <div className="notifications-item-title">
                                            <h4>
                                                {notification.title || "Notification"}
                                            </h4>

                                            {!notification.isRead && (
                                                <span className="notification-unread-label">
                                                    New
                                                </span>
                                            )}
                                        </div>

                                        <p>
                                            {notification.message || ""}
                                        </p>

                                        <span className="notification-date">
                                            {formatDate(notification.createdAt)}
                                        </span>
                                    </div>

                                    <div className="notifications-item-actions">
                                        {!notification.isRead && (
                                            <button
                                                type="button"
                                                title="Mark as read"
                                                aria-label="Mark notification as read"
                                                disabled={isUpdating}
                                                onClick={() =>
                                                    handleMarkAsRead(notification)
                                                }
                                            >
                                                <FaCheck />
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="notification-delete-button"
                                            title="Delete notification"
                                            aria-label="Delete notification"
                                            onClick={() =>
                                                handleDelete(notification)
                                            }
                                        >
                                            <FaTrash />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Notifications;
