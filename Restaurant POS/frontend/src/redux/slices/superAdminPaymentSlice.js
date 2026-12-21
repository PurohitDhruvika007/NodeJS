
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

export const fetchSuperAdminPayments = createAsyncThunk(
    "superAdminPayments/fetchPayments",
    async (_, thunkAPI) => {
        try {
            const response = await api.get("/super-admin/payments");

            const data = response?.data?.data || response?.data || {};

            return {
                payments: Array.isArray(data)
                    ? data
                    : data.payments || [],
                pagination: data.pagination || null,
                message: response?.data?.message || ""
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    payments: [],
    pagination: null,
    isLoading: false,
    error: null,
    message: ""
};

const superAdminPaymentSlice = createSlice({
    name: "superAdminPayments",
    initialState,

    reducers: {
        clearSuperAdminPaymentError: (state) => {
            state.error = null;
        },

        clearSuperAdminPaymentMessage: (state) => {
            state.message = "";
        },

        resetSuperAdminPayments: () => ({ ...initialState })
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchSuperAdminPayments.pending, (state) => {
                state.isLoading = true;
                state.error = null;
                state.message = "";
            })

            .addCase(fetchSuperAdminPayments.fulfilled, (state, action) => {
                state.isLoading = false;
                state.payments = action.payload.payments;
                state.pagination = action.payload.pagination;
                state.message = action.payload.message;
            })

            .addCase(fetchSuperAdminPayments.rejected, (state, action) => {
                state.isLoading = false;
                state.error =
                    action.payload || "Unable to fetch payment records.";
            });
    }
});

export const {
    clearSuperAdminPaymentError,
    clearSuperAdminPaymentMessage,
    resetSuperAdminPayments
} = superAdminPaymentSlice.actions;

export default superAdminPaymentSlice.reducer;
