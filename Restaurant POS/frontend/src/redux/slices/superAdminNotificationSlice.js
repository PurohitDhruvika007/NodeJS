
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    "Something went wrong.";

export const fetchSuperAdminNotifications = createAsyncThunk(
    "superAdminNotifications/fetchAll",
    async (params = {}, { rejectWithValue }) => {
        try {
            const response = await api.get(
                "/super-admin/notifications",
                { params }
            );

            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchSuperAdminUnreadCount = createAsyncThunk(
    "superAdminNotifications/unreadCount",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.get(
                "/super-admin/notifications/unread-count"
            );

            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markSuperAdminNotificationRead = createAsyncThunk(
    "superAdminNotifications/markRead",
    async (id, { rejectWithValue }) => {
        try {
            const response = await api.patch(
                `/super-admin/notifications/${id}/read`
            );

            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markAllSuperAdminNotificationsRead = createAsyncThunk(
    "superAdminNotifications/markAllRead",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.patch(
                "/super-admin/notifications/mark-all-read"
            );

            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const deleteSuperAdminNotification = createAsyncThunk(
    "superAdminNotifications/delete",
    async (id, { rejectWithValue }) => {
        try {
            const response = await api.delete(
                `/super-admin/notifications/${id}`
            );

            return { id, ...response.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    notifications: [],
    unreadCount: 0,
    pagination: null,
    isLoading: false,
    isSubmitting: false,
    error: null,
    message: null
};

const superAdminNotificationSlice = createSlice({
    name: "superAdminNotifications",
    initialState,
    reducers: {
        clearSuperAdminNotificationError: (state) => {
            state.error = null;
        },
        clearSuperAdminNotificationMessage: (state) => {
            state.message = null;
        },
        resetSuperAdminNotifications: () => initialState
    },
    extraReducers: (builder) => {
        builder
            // Fetch notifications
            .addCase(
                fetchSuperAdminNotifications.pending,
                (state) => {
                    state.isLoading = true;
                    state.error = null;
                }
            )
            .addCase(
                fetchSuperAdminNotifications.fulfilled,
                (state, action) => {
                    state.isLoading = false;

                    const data = action.payload;

                    state.notifications =
                        data.notifications ||
                        data.data?.notifications ||
                        data.data ||
                        [];

                    state.pagination =
                        data.pagination ||
                        data.data?.pagination ||
                        null;
                }
            )
            .addCase(
                fetchSuperAdminNotifications.rejected,
                (state, action) => {
                    state.isLoading = false;
                    state.error = action.payload;
                }
            )

            // Fetch unread count
            .addCase(
                fetchSuperAdminUnreadCount.fulfilled,
                (state, action) => {
                    const data = action.payload;

                    state.unreadCount = Number(
                        data.unreadCount ??
                        data.count ??
                        data.data?.unreadCount ??
                        data.data?.count ??
                        0
                    );
                }
            )

            // Mark notification as read
            .addCase(
                markSuperAdminNotificationRead.pending,
                (state) => {
                    state.isSubmitting = true;
                    state.error = null;
                }
            )
            .addCase(
                markSuperAdminNotificationRead.fulfilled,
                (state, action) => {
                    state.isSubmitting = false;

                    const data = action.payload;
                    const notification =
                        data.notification ||
                        data.data?.notification ||
                        data.data;

                    const id =
                        notification?._id ||
                        notification?.id;

                    const target = state.notifications.find(
                        (item) =>
                            String(item._id || item.id) ===
                            String(id || action.meta.arg)
                    );

                    if (target) {
                        target.isRead = true;
                        target.readAt =
                            notification?.readAt ||
                            target.readAt;
                    }

                    state.unreadCount = Math.max(
                        0,
                        state.unreadCount - 1
                    );

                    state.message =
                        data.message || "Notification marked as read.";
                }
            )
            .addCase(
                markSuperAdminNotificationRead.rejected,
                (state, action) => {
                    state.isSubmitting = false;
                    state.error = action.payload;
                }
            )

            // Mark all notifications as read
            .addCase(
                markAllSuperAdminNotificationsRead.pending,
                (state) => {
                    state.isSubmitting = true;
                    state.error = null;
                }
            )
            .addCase(
                markAllSuperAdminNotificationsRead.fulfilled,
                (state, action) => {
                    state.isSubmitting = false;

                    state.notifications.forEach((notification) => {
                        notification.isRead = true;
                    });

                    state.unreadCount = 0;
                    state.message =
                        action.payload.message ||
                        "All notifications marked as read.";
                }
            )
            .addCase(
                markAllSuperAdminNotificationsRead.rejected,
                (state, action) => {
                    state.isSubmitting = false;
                    state.error = action.payload;
                }
            )

            // Delete notification
            .addCase(
                deleteSuperAdminNotification.pending,
                (state) => {
                    state.isSubmitting = true;
                    state.error = null;
                }
            )
            .addCase(
                deleteSuperAdminNotification.fulfilled,
                (state, action) => {
                    state.isSubmitting = false;

                    const deletedNotification =
                        state.notifications.find(
                            (item) =>
                                String(item._id || item.id) ===
                                String(action.payload.id)
                        );

                    if (deletedNotification && !deletedNotification.isRead) {
                        state.unreadCount = Math.max(
                            0,
                            state.unreadCount - 1
                        );
                    }

                    state.notifications =
                        state.notifications.filter(
                            (item) =>
                                String(item._id || item.id) !==
                                String(action.payload.id)
                        );

                    state.message =
                        action.payload.message ||
                        "Notification deleted successfully.";
                }
            )
            .addCase(
                deleteSuperAdminNotification.rejected,
                (state, action) => {
                    state.isSubmitting = false;
                    state.error = action.payload;
                }
            );
    }
});

export const {
    clearSuperAdminNotificationError,
    clearSuperAdminNotificationMessage,
    resetSuperAdminNotifications
} = superAdminNotificationSlice.actions;

export default superAdminNotificationSlice.reducer;
