
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import dashboardService from "../../services/dashboardService";

const getErrorMessage = (error, fallback) =>
    error.response?.data?.message ||
    error.message ||
    fallback;

const extractDashboard = (response) =>
    response?.dashboard ||
    response?.data?.dashboard ||
    response?.data?.data?.dashboard ||
    response?.data ||
    response;

export const fetchManagerDashboard = createAsyncThunk(
    "dashboard/fetchManagerDashboard",
    async (filters = {}, thunkAPI) => {
        try {
            const response = await dashboardService.getManagerDashboard(filters);
            return extractDashboard(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Unable to load manager dashboard.")
            );
        }
    }
);

export const fetchEmployeeDashboard = createAsyncThunk(
    "dashboard/fetchEmployeeDashboard",
    async (filters = {}, thunkAPI) => {
        try {
            const response = await dashboardService.getEmployeeDashboard(filters);
            return extractDashboard(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Unable to load employee dashboard.")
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
                state.message = "";
            })
            .addCase(fetchManagerDashboard.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })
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
                state.message = "";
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
