
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    fetchSuperAdminNotifications,
    fetchSuperAdminUnreadCount,
    markSuperAdminNotificationRead,
    markAllSuperAdminNotificationsRead,
    deleteSuperAdminNotification,
} from "../../redux/slices/superAdminNotificationSlice";
import "./Notifications.css";

const Notifications = () => {
    const dispatch = useDispatch();

    const {
        notifications = [],
        unreadCount = 0,
        isLoading,
        isSubmitting,
        error,
    } = useSelector((state) => state.superAdminNotifications);

    useEffect(() => {
        dispatch(fetchSuperAdminNotifications());
        dispatch(fetchSuperAdminUnreadCount());
    }, [dispatch]);

    const handleMarkRead = async (id) => {
        await dispatch(markSuperAdminNotificationRead(id));
        dispatch(fetchSuperAdminUnreadCount());
    };

    const handleMarkAllRead = async () => {
        await dispatch(markAllSuperAdminNotificationsRead());
        dispatch(fetchSuperAdminNotifications());
        dispatch(fetchSuperAdminUnreadCount());
    };

    const handleDelete = async (id) => {
        await dispatch(deleteSuperAdminNotification(id));
        dispatch(fetchSuperAdminUnreadCount());
    };

    const getNotificationType = (type) => {
        return (type || "general").toLowerCase();
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className="super-notifications-page">
            <div className="super-notifications-heading">
                <div>
                    <h1>Notifications</h1>
                    <p>Manage all your platform notifications.</p>
                </div>

                <button
                    className="super-mark-all-btn"
                    onClick={handleMarkAllRead}
                    disabled={isSubmitting || unreadCount === 0}
                >
                    Mark all as read
                </button>
            </div>

            <div className="super-notification-summary">
                <div className="super-notification-summary-icon">
                    <i className="bi bi-bell"></i>
                </div>

                <div>
                    <span>Unread Notifications</span>
                    <h2>{unreadCount}</h2>
                </div>
            </div>

            <div className="super-notification-list-card">
                <div className="super-notification-list-header">
                    <div>
                        <h3>All Notifications</h3>
                        <p>Your latest platform updates and alerts.</p>
                    </div>

                    <button
                        className="super-notification-refresh"
                        onClick={() => {
                            dispatch(fetchSuperAdminNotifications());
                            dispatch(fetchSuperAdminUnreadCount());
                        }}
                        title="Refresh notifications"
                    >
                        <i className="bi bi-arrow-clockwise"></i>
                    </button>
                </div>

                {error && (
                    <div className="super-notification-error">
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="super-notification-state">
                        <div className="super-notification-spinner"></div>
                        <p>Loading notifications...</p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="super-notification-state">
                        <i className="bi bi-bell-slash"></i>
                        <h3>No notifications yet</h3>
                        <p>You're all caught up. New notifications will appear here.</p>
                    </div>
                ) : (
                    <div className="super-notification-items">
                        {notifications.map((notification) => {
                            const id = notification._id || notification.id;
                            const isRead = Boolean(notification.isRead);

                            return (
                                <div
                                    className={`super-notification-item ${!isRead ? "unread" : ""
                                        }`}
                                    key={id}
                                >
                                    <div className={`super-notification-type ${getNotificationType(notification.type)}`}>
                                        <i className="bi bi-bell"></i>
                                    </div>

                                    <div className="super-notification-content">
                                        <div className="super-notification-title-row">
                                            <h4>
                                                {notification.title || "Notification"}
                                            </h4>

                                            {!isRead && (
                                                <span className="super-unread-dot"></span>
                                            )}
                                        </div>

                                        <p>
                                            {notification.message || "No message available."}
                                        </p>

                                        <span className="super-notification-date">
                                            <i className="bi bi-clock"></i>
                                            {formatDate(
                                                notification.createdAt ||
                                                notification.updatedAt
                                            )}
                                        </span>
                                    </div>

                                    <div className="super-notification-actions">
                                        {!isRead && (
                                            <button
                                                onClick={() => handleMarkRead(id)}
                                                title="Mark as read"
                                                disabled={isSubmitting}
                                            >
                                                <i className="bi bi-check2"></i>
                                            </button>
                                        )}

                                        <button
                                            className="delete"
                                            onClick={() => handleDelete(id)}
                                            title="Delete notification"
                                            disabled={isSubmitting}
                                        >
                                            <i className="bi bi-trash3"></i>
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
};

export default Notifications;
