
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import paymentService from "../../services/paymentService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const extractPaymentResponse = (response) => {
    const data = response?.data || response;

    return {
        payment: data?.payment || null,
        invoice: data?.invoice || null,
        message: data?.message || "Payment completed successfully."
    };
};

export const createPayment = createAsyncThunk(
    "payments/createPayment",
    async (paymentData, thunkAPI) => {
        try {
            const response = await paymentService.createPayment(paymentData);
            const result = extractPaymentResponse(response);

            if (!result.payment) {
                return thunkAPI.rejectWithValue(
                    "Payment response is invalid."
                );
            }

            return result;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    payment: null,
    invoice: null,
    loading: false,
    error: null,
    success: false,
    message: ""
};

const paymentSlice = createSlice({
    name: "payments",
    initialState,

    reducers: {
        clearPaymentError: (state) => {
            state.error = null;
        },

        clearPaymentData: () => ({ ...initialState })
    },

    extraReducers: (builder) => {
        builder
            .addCase(createPayment.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.success = false;
                state.message = "";
            })

            .addCase(createPayment.fulfilled, (state, action) => {
                state.loading = false;
                state.payment = action.payload.payment;
                state.invoice = action.payload.invoice;
                state.success = true;
                state.message = action.payload.message;
            })

            .addCase(createPayment.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || "Unable to process payment.";
                state.success = false;
                state.message = state.error;
            });
    }
});

export const {
    clearPaymentError,
    clearPaymentData
} = paymentSlice.actions;

export default paymentSlice.reducer;
