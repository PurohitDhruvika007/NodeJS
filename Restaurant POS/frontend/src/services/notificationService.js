
import api from "./api";

const NOTIFICATION_URL = "/notifications";

const getNotifications = async (params = {}) => {
    const response = await api.get(NOTIFICATION_URL, { params });
    return response.data;
};

const getUnreadCount = async () => {
    const response = await api.get(`${NOTIFICATION_URL}/unread-count`);
    return response.data;
};

const markNotificationAsRead = async (id) => {
    const response = await api.patch(
        `${NOTIFICATION_URL}/${id}/read`
    );

    return response.data;
};

const markAllNotificationsAsRead = async () => {
    const response = await api.patch(
        `${NOTIFICATION_URL}/read-all`
    );

    return response.data;
};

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
