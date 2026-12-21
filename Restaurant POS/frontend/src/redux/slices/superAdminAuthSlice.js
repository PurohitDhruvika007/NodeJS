
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const superAdminLogin = createAsyncThunk(
    "superAdminAuth/login",
    async (credentials, thunkAPI) => {
        try {
            const response = await api.post(
                "/super-admin/auth/login",
                credentials
            );

            const data = response.data?.data || response.data;

            return {
                superAdmin:
                    data.superAdmin ||
                    data.user ||
                    response.data.superAdmin ||
                    response.data.user ||
                    null,
                message: response.data?.message || "Login successful."
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Super Admin login failed."
            );
        }
    }
);

export const getCurrentSuperAdmin = createAsyncThunk(
    "superAdminAuth/getCurrent",
    async (_, thunkAPI) => {
        try {
            const response = await api.get("/super-admin/auth/me");

            const data = response.data?.data || response.data;

            return (
                data.superAdmin ||
                data.user ||
                response.data.superAdmin ||
                response.data.user ||
                data
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to verify Super Admin session."
            );
        }
    }
);

export const superAdminLogout = createAsyncThunk(
    "superAdminAuth/logout",
    async (_, thunkAPI) => {
        try {
            await api.post("/super-admin/auth/logout");
            return true;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Logout failed."
            );
        }
    }
);

export const changeSuperAdminPassword = createAsyncThunk(
    "superAdminAuth/changePassword",
    async (passwordData, thunkAPI) => {
        try {
            const response = await api.put(
                "/super-admin/auth/change-password",
                passwordData
            );

            return response.data?.message || "Password changed successfully.";
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Unable to change password."
            );
        }
    }
);

const initialState = {
    superAdmin: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: false,
    error: null,
    message: null
};

const superAdminAuthSlice = createSlice({
    name: "superAdminAuth",
    initialState,
    reducers: {
        clearSuperAdminAuthError: (state) => {
            state.error = null;
        },
        clearSuperAdminAuthMessage: (state) => {
            state.message = null;
        },
        resetSuperAdminAuth: () => initialState
    },
    extraReducers: (builder) => {
        builder
            // Login
            .addCase(superAdminLogin.pending, (state) => {
                state.isLoading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(superAdminLogin.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isAuthenticated = true;
                state.superAdmin = action.payload.superAdmin;
                state.message = action.payload.message;
                state.isInitialized = true;
            })
            .addCase(superAdminLogin.rejected, (state, action) => {
                state.isLoading = false;
                state.isAuthenticated = false;
                state.superAdmin = null;
                state.error = action.payload;
                state.isInitialized = true;
            })

            // Get Current Super Admin
            .addCase(getCurrentSuperAdmin.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getCurrentSuperAdmin.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isAuthenticated = true;
                state.superAdmin = action.payload;
                state.isInitialized = true;
            })
            .addCase(getCurrentSuperAdmin.rejected, (state) => {
                state.isLoading = false;
                state.isAuthenticated = false;
                state.superAdmin = null;
                state.isInitialized = true;
            })

            // Logout
            .addCase(superAdminLogout.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(superAdminLogout.fulfilled, () => initialState)
            .addCase(superAdminLogout.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // Change Password
            .addCase(changeSuperAdminPassword.pending, (state) => {
                state.isLoading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(changeSuperAdminPassword.fulfilled, (state, action) => {
                state.isLoading = false;
                state.message = action.payload;
            })
            .addCase(changeSuperAdminPassword.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    }
});

export const {
    clearSuperAdminAuthError,
    clearSuperAdminAuthMessage,
    resetSuperAdminAuth
} = superAdminAuthSlice.actions;

export default superAdminAuthSlice.reducer;
