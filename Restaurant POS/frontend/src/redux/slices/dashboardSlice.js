
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import dashboardService from "../../services/dashboardService";

export const fetchManagerDashboard = createAsyncThunk(
    "dashboard/fetchManagerDashboard",
    async (_, thunkAPI) => {
        try {
            const response = await dashboardService.getManagerDashboard();
            return response.dashboard;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to load manager dashboard."
            );
        }
    }
);

export const fetchEmployeeDashboard = createAsyncThunk(
    "dashboard/fetchEmployeeDashboard",
    async (_, thunkAPI) => {
        try {
            const response = await dashboardService.getEmployeeDashboard();
            return response.dashboard;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to load employee dashboard."
            );
        }
    }
);

const initialState = {
    managerData: null,
    employeeData: null,

    isLoading: false,
    isError: false,
    message: ""
};

const dashboardSlice = createSlice({
    name: "dashboard",
    initialState,

    reducers: {
        resetDashboard: (state) => {
            state.managerData = null;
            state.employeeData = null;
            state.isLoading = false;
            state.isError = false;
            state.message = "";
        }
    },

    extraReducers: (builder) => {
        builder
            // Manager Dashboard
            .addCase(fetchManagerDashboard.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchManagerDashboard.fulfilled, (state, action) => {
                state.isLoading = false;
                state.managerData = action.payload;
                state.employeeData = null;
                state.isError = false;
            })
            .addCase(fetchManagerDashboard.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Employee Dashboard
            .addCase(fetchEmployeeDashboard.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchEmployeeDashboard.fulfilled, (state, action) => {
                state.isLoading = false;
                state.employeeData = action.payload;
                state.managerData = null;
                state.isError = false;
            })
            .addCase(fetchEmployeeDashboard.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { resetDashboard } = dashboardSlice.actions;

export default dashboardSlice.reducer;
