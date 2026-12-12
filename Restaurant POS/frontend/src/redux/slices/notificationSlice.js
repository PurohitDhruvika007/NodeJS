
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import notificationService from "../../services/notificationService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

export const fetchNotifications = createAsyncThunk(
    "notifications/fetchNotifications",
    async (_, thunkAPI) => {
        try {
            const response = await notificationService.getNotifications();
            return response.notifications || [];
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchUnreadCount = createAsyncThunk(
    "notifications/fetchUnreadCount",
    async (_, thunkAPI) => {
        try {
            const response = await notificationService.getUnreadCount();
            return response.unreadCount ?? 0;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markNotificationAsRead = createAsyncThunk(
    "notifications/markNotificationAsRead",
    async (id, thunkAPI) => {
        try {
            const response =
                await notificationService.markNotificationAsRead(id);

            return response.notification;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markAllNotificationsAsRead = createAsyncThunk(
    "notifications/markAllNotificationsAsRead",
    async (_, thunkAPI) => {
        try {
            const response =
                await notificationService.markAllNotificationsAsRead();

            return response;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const deleteNotification = createAsyncThunk(
    "notifications/deleteNotification",
    async (id, thunkAPI) => {
        try {
            await notificationService.deleteNotification(id);
            return id;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    isUpdating: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const notificationSlice = createSlice({
    name: "notifications",
    initialState,

    reducers: {
        resetNotificationStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },

        clearNotifications: () => initialState
    },

    extraReducers: (builder) => {
        builder
            // Fetch notifications
            .addCase(fetchNotifications.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchNotifications.fulfilled, (state, action) => {
                state.isLoading = false;
                state.notifications = action.payload;

                state.unreadCount = action.payload.filter(
                    (notification) => !notification.isRead
                ).length;
            })
            .addCase(fetchNotifications.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Fetch unread count
            .addCase(fetchUnreadCount.fulfilled, (state, action) => {
                state.unreadCount = action.payload;
            })
            .addCase(fetchUnreadCount.rejected, (state, action) => {
                state.isError = true;
                state.message = action.payload;
            })

            // Mark one notification as read
            .addCase(markNotificationAsRead.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(markNotificationAsRead.fulfilled, (state, action) => {
                state.isUpdating = false;

                const updatedNotification = action.payload;
                const notificationId = updatedNotification._id;

                const existingNotification = state.notifications.find(
                    (notification) => notification._id === notificationId
                );

                if (existingNotification && !existingNotification.isRead) {
                    state.unreadCount = Math.max(
                        0,
                        state.unreadCount - 1
                    );
                }

                state.notifications = state.notifications.map((notification) =>
                    notification._id === notificationId
                        ? updatedNotification
                        : notification
                );

                state.isSuccess = true;
            })
            .addCase(markNotificationAsRead.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Mark all notifications as read
            .addCase(markAllNotificationsAsRead.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(markAllNotificationsAsRead.fulfilled, (state) => {
                state.isUpdating = false;

                state.notifications = state.notifications.map(
                    (notification) => ({
                        ...notification,
                        isRead: true
                    })
                );

                state.unreadCount = 0;
                state.isSuccess = true;
            })
            .addCase(markAllNotificationsAsRead.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Delete notification
            .addCase(deleteNotification.fulfilled, (state, action) => {
                const deletedNotification = state.notifications.find(
                    (notification) => notification._id === action.payload
                );

                if (deletedNotification && !deletedNotification.isRead) {
                    state.unreadCount = Math.max(
                        0,
                        state.unreadCount - 1
                    );
                }

                state.notifications = state.notifications.filter(
                    (notification) => notification._id !== action.payload
                );

                state.isSuccess = true;
            })
            .addCase(deleteNotification.rejected, (state, action) => {
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    resetNotificationStatus,
    clearNotifications
} = notificationSlice.actions;

export default notificationSlice.reducer;
