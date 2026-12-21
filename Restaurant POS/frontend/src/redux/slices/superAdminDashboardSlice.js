
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchSuperAdminDashboard = createAsyncThunk(
    "superAdminDashboard/fetchDashboard",
    async (_, thunkAPI) => {
        try {
            const response = await api.get("/super-admin/dashboard");

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to load dashboard data."
            );
        }
    }
);

const initialState = {
    dashboard: null,
    isLoading: false,
    error: null
};

const superAdminDashboardSlice = createSlice({
    name: "superAdminDashboard",
    initialState,
    reducers: {
        clearDashboardError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchSuperAdminDashboard.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchSuperAdminDashboard.fulfilled, (state, action) => {
                state.isLoading = false;
                state.dashboard = action.payload;
            })
            .addCase(fetchSuperAdminDashboard.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    }
});

export const { clearDashboardError } = superAdminDashboardSlice.actions;

export default superAdminDashboardSlice.reducer;
