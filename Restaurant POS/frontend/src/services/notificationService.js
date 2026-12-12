
import api from "./api";

const NOTIFICATION_URL = "/notifications";

// Get all logged-in user's notifications
const getNotifications = async () => {
    const response = await api.get(NOTIFICATION_URL);
    return response.data;
};

// Get unread notification count
const getUnreadCount = async () => {
    const response = await api.get(
        `${NOTIFICATION_URL}/unread-count`
    );

    return response.data;
};

// Mark one notification as read
const markNotificationAsRead = async (id) => {
    const response = await api.patch(
        `${NOTIFICATION_URL}/${id}/read`
    );

    return response.data;
};

// Mark all notifications as read
const markAllNotificationsAsRead = async () => {
    const response = await api.patch(
        `${NOTIFICATION_URL}/read-all`
    );

    return response.data;
};

// Delete one notification
const deleteNotification = async (id) => {
    const response = await api.delete(
        `${NOTIFICATION_URL}/${id}`
    );

    return response.data;
};

const notificationService = {
    getNotifications,
    getUnreadCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
};

export default notificationService;
