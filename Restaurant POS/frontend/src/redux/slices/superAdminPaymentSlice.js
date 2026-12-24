
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

// ==========================================
// FETCH SUPER ADMIN PAYMENTS
// ==========================================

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

// ==========================================
// VERIFY / UPDATE SUBSCRIPTION PAYMENT
// ==========================================

export const updateSuperAdminPaymentStatus = createAsyncThunk(
    "superAdminPayments/updatePaymentStatus",
    async ({ id, status }, thunkAPI) => {
        try {
            const response = await api.patch(
                `/super-admin/payments/${id}/status`,
                { status }
            );

            const data = response?.data?.data || response?.data || {};

            return {
                id,
                status,
                payment:
                    data.payment ||
                    data.subscriptionPayment ||
                    data
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {
    payments: [],
    pagination: null,
    isLoading: false,
    updatingPaymentId: null,
    error: null,
    message: ""
};

// ==========================================
// SLICE
// ==========================================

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

            // FETCH PAYMENTS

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
            })

            // UPDATE PAYMENT STATUS

            .addCase(updateSuperAdminPaymentStatus.pending, (state, action) => {
                state.updatingPaymentId = action.meta.arg.id;
                state.error = null;
                state.message = "";
            })

            .addCase(updateSuperAdminPaymentStatus.fulfilled, (state, action) => {
                state.updatingPaymentId = null;

                const { id, status, payment } = action.payload;

                const index = state.payments.findIndex(
                    (item) => item._id === id
                );

                if (index !== -1) {
                    state.payments[index] = {
                        ...state.payments[index],
                        ...(payment && typeof payment === "object"
                            ? payment
                            : {}),
                        status
                    };
                }

                state.message =
                    status === "Success"
                        ? "Payment verified successfully. Subscription access has been activated."
                        : "Payment status updated successfully.";
            })

            .addCase(updateSuperAdminPaymentStatus.rejected, (state, action) => {
                state.updatingPaymentId = null;
                state.error =
                    action.payload || "Unable to update payment status.";
            });
    }
});

// ==========================================
// EXPORTS
// ==========================================

export const {
    clearSuperAdminPaymentError,
    clearSuperAdminPaymentMessage,
    resetSuperAdminPayments
} = superAdminPaymentSlice.actions;

export default superAdminPaymentSlice.reducer;
