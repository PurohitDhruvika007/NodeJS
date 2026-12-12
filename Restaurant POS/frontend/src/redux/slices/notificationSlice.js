
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import notificationService from "../../services/notificationService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const getNotificationsData = (response) =>
    response?.notifications ||
    response?.data?.notifications ||
    (Array.isArray(response) ? response : []);

const getNotificationData = (response) =>
    response?.notification ||
    response?.data?.notification ||
    response?.data ||
    response;

export const fetchNotifications = createAsyncThunk(
    "notifications/fetchNotifications",
    async (params = {}, thunkAPI) => {
        try {
            const response = await notificationService.getNotifications(params);
            return getNotificationsData(response);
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

            return (
                response?.unreadCount ??
                response?.count ??
                response?.data?.unreadCount ??
                0
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markNotificationAsRead = createAsyncThunk(
    "notifications/markAsRead",
    async (id, thunkAPI) => {
        try {
            const response =
                await notificationService.markNotificationAsRead(id);

            return {
                id,
                notification: getNotificationData(response)
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const markAllNotificationsAsRead = createAsyncThunk(
    "notifications/markAllAsRead",
    async (_, thunkAPI) => {
        try {
            await notificationService.markAllNotificationsAsRead();
            return true;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const deleteNotification = createAsyncThunk(
    "notifications/delete",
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

        clearNotifications: (state) => {
            state.notifications = [];
            state.unreadCount = 0;
            state.isLoading = false;
            state.isUpdating = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        }
    },
    extraReducers: (builder) => {
        builder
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

            .addCase(fetchUnreadCount.fulfilled, (state, action) => {
                state.unreadCount = action.payload;
            })

            .addCase(markNotificationAsRead.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(markNotificationAsRead.fulfilled, (state, action) => {
                state.isUpdating = false;

                const { id, notification } = action.payload;

                state.notifications = state.notifications.map((item) =>
                    (item._id || item.id) === id
                        ? { ...item, ...notification, isRead: true }
                        : item
                );

                state.unreadCount = Math.max(0, state.unreadCount - 1);
                state.isSuccess = true;
            })
            .addCase(markNotificationAsRead.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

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

            .addCase(deleteNotification.fulfilled, (state, action) => {
                const deletedNotification = state.notifications.find(
                    (notification) =>
                        (notification._id || notification.id) === action.payload
                );

                if (deletedNotification && !deletedNotification.isRead) {
                    state.unreadCount = Math.max(0, state.unreadCount - 1);
                }

                state.notifications = state.notifications.filter(
                    (notification) =>
                        (notification._id || notification.id) !== action.payload
                );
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
