
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import dashboardService from "../../services/dashboardService";

const getErrorMessage = (error, fallback) =>
    error.response?.data?.message ||
    error.message ||
    fallback;

const normalizeDashboard = (response) => {
    const payload = response?.data ?? response;

    const dashboard =
        payload?.dashboard ||
        payload?.data?.dashboard ||
        payload?.data ||
        payload;

    const orderStats = dashboard?.orderStats || dashboard?.orders || {};
    const stats = dashboard?.stats || {};

    const dailyRevenue = dashboard?.charts?.dailyRevenue || [];

    return {
        ...dashboard,

        orders: {
            total: orderStats.total ?? stats.totalOrders ?? 0,
            completed: orderStats.completed ?? 0,
            pending: orderStats.pending ?? 0,
            preparing: orderStats.preparing ?? 0,
            ready: orderStats.ready ?? 0,
            cancelled: orderStats.cancelled ?? 0,
            paid: orderStats.paid ?? 0,
            unpaid: orderStats.unpaid ?? 0
        },

        revenue:
            dashboard?.revenue ??
            stats.totalRevenue ??
            0,

        charts: {
            ...(dashboard?.charts || {}),
            dailyRevenue: dailyRevenue.map((item) => ({
                ...item,
                _id: item._id ?? item.date ?? "",
                totalRevenue: item.totalRevenue ?? item.revenue ?? 0
            }))
        },

        recentOrders: dashboard?.recentOrders || []
    };
};

export const fetchManagerDashboard = createAsyncThunk(
    "dashboard/fetchManagerDashboard",
    async (filters = {}, thunkAPI) => {
        try {
            const response =
                await dashboardService.getManagerDashboard(filters);

            return normalizeDashboard(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(
                    error,
                    "Unable to load manager dashboard."
                )
            );
        }
    }
);

export const fetchEmployeeDashboard = createAsyncThunk(
    "dashboard/fetchEmployeeDashboard",
    async (filters = {}, thunkAPI) => {
        try {
            const response =
                await dashboardService.getEmployeeDashboard(filters);

            return normalizeDashboard(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(
                    error,
                    "Unable to load employee dashboard."
                )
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
