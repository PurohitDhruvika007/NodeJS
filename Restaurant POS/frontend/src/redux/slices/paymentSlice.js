
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import paymentService from "../../services/paymentService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

export const fetchPayments = createAsyncThunk(
    "payments/fetchPayments",
    async (filters = {}, thunkAPI) => {
        try {
            return await paymentService.getPayments(filters);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const refundPayment = createAsyncThunk(
    "payments/refundPayment",
    async (paymentId, thunkAPI) => {
        try {
            return await paymentService.refundPayment(paymentId);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const paymentSlice = createSlice({
    name: "payments",

    initialState: {
        payments: [],
        loading: false,
        refundLoading: false,
        error: null,
        refundError: null
    },

    reducers: {
        clearPaymentError: (state) => {
            state.error = null;
            state.refundError = null;
        }
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchPayments.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPayments.fulfilled, (state, action) => {
                state.loading = false;
                state.payments = action.payload?.payments || [];
            })
            .addCase(fetchPayments.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(refundPayment.pending, (state) => {
                state.refundLoading = true;
                state.refundError = null;
            })
            .addCase(refundPayment.fulfilled, (state, action) => {
                state.refundLoading = false;

                const refunded = action.payload?.payment;

                if (refunded) {
                    state.payments = state.payments.map((payment) =>
                        payment._id === refunded._id
                            ? {
                                ...payment,
                                ...refunded
                            }
                            : payment
                    );
                }
            })
            .addCase(refundPayment.rejected, (state, action) => {
                state.refundLoading = false;
                state.refundError = action.payload;
            });
    }
});

export const { clearPaymentError } = paymentSlice.actions;

export default paymentSlice.reducer;
