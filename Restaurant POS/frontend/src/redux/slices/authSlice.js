
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import authService from "../../services/authService";

export const loginUser = createAsyncThunk(
    "auth/login",
    async (credentials, thunkAPI) => {
        try {
            return await authService.login(credentials);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Login failed. Please try again."
            );
        }
    }
);

export const logoutUser = createAsyncThunk(
    "auth/logout",
    async (_, thunkAPI) => {
        try {
            await authService.logout();
            return true;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Logout request failed."
            );
        }
    }
);

export const restoreSession = createAsyncThunk(
    "auth/restoreSession",
    async (_, thunkAPI) => {
        try {
            return await authService.getMe();
        } catch (error) {
            if (error.response?.status === 401) {
                return null;
            }

            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to verify your session. Please try again."
            );
        }
    }
);

export const updatePassword = createAsyncThunk(
    "auth/changePassword",
    async (passwordData, thunkAPI) => {
        try {
            return await authService.changePassword(passwordData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Password change failed. Please try again."
            );
        }
    }
);

const initialState = {
    user: null,
    restaurant: null,
    subscriptionAccess: null,

    isAuthenticated: false,
    isLoading: true,
    isLoggingOut: false,
    isChangingPassword: false,

    isError: false,
    isSuccess: false,
    message: ""
};

const authSlice = createSlice({
    name: "auth",
    initialState,

    reducers: {
        resetAuthStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },

        clearAuthSession: (state) => {
            state.user = null;
            state.restaurant = null;
            state.subscriptionAccess = null;

            state.isAuthenticated = false;
            state.isLoading = false;
            state.isLoggingOut = false;
            state.isChangingPassword = false;

            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        }
    },

    extraReducers: (builder) => {
        builder
            // LOGIN
            .addCase(loginUser.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })

            .addCase(loginUser.fulfilled, (state, action) => {
                state.isLoading = false;

                state.user = action.payload?.user || null;
                state.restaurant = action.payload?.restaurant || null;
                state.subscriptionAccess =
                    action.payload?.subscriptionAccess || null;

                state.isAuthenticated = Boolean(action.payload?.user);
                state.isSuccess = true;
                state.isError = false;

                state.message =
                    action.payload?.message || "Login successful";
            })

            .addCase(loginUser.rejected, (state, action) => {
                state.isLoading = false;

                state.user = null;
                state.restaurant = null;
                state.subscriptionAccess = null;

                state.isAuthenticated = false;
                state.isError = true;
                state.isSuccess = false;

                state.message = action.payload;
            })

            // LOGOUT
            .addCase(logoutUser.pending, (state) => {
                state.isLoggingOut = true;
                state.isError = false;
            })

            .addCase(logoutUser.fulfilled, (state) => {
                state.user = null;
                state.restaurant = null;
                state.subscriptionAccess = null;

                state.isAuthenticated = false;
                state.isLoggingOut = false;

                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })

            .addCase(logoutUser.rejected, (state, action) => {
                state.user = null;
                state.restaurant = null;
                state.subscriptionAccess = null;

                state.isAuthenticated = false;
                state.isLoggingOut = false;

                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            })

            // RESTORE SESSION
            .addCase(restoreSession.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })

            .addCase(restoreSession.fulfilled, (state, action) => {
                state.isLoading = false;

                state.user = action.payload?.user || null;
                state.restaurant = action.payload?.restaurant || null;

                state.subscriptionAccess =
                    action.payload?.subscriptionAccess || null;

                state.isAuthenticated = Boolean(action.payload?.user);

                state.isError = false;
                state.message = "";
            })

            .addCase(restoreSession.rejected, (state, action) => {
                state.isLoading = false;

                state.user = null;
                state.restaurant = null;
                state.subscriptionAccess = null;

                state.isAuthenticated = false;
                state.isError = true;
                state.message = action.payload;
            })

            // CHANGE PASSWORD
            .addCase(updatePassword.pending, (state) => {
                state.isChangingPassword = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })

            .addCase(updatePassword.fulfilled, (state, action) => {
                state.isChangingPassword = false;
                state.isError = false;
                state.isSuccess = true;

                state.message =
                    action.payload.message ||
                    "Password changed successfully";
            })

            .addCase(updatePassword.rejected, (state, action) => {
                state.isChangingPassword = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            });
    }
});

export const {
    resetAuthStatus,
    clearAuthSession
} = authSlice.actions;

export default authSlice.reducer;
