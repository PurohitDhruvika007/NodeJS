
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import paymentService from "../../services/paymentService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

export const createPayment = createAsyncThunk(
    "payments/createPayment",
    async (paymentData, thunkAPI) => {
        try {
            return await paymentService.createPayment(paymentData);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const paymentSlice = createSlice({
    name: "payments",

    initialState: {
        payment: null,
        invoice: null,
        loading: false,
        error: null
    },

    reducers: {
        clearPaymentError: (state) => {
            state.error = null;
        },
        clearPaymentData: (state) => {
            state.payment = null;
            state.invoice = null;
            state.error = null;
        }
    },

    extraReducers: (builder) => {
        builder
            .addCase(createPayment.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createPayment.fulfilled, (state, action) => {
                state.loading = false;
                state.payment = action.payload?.payment || null;
                state.invoice = action.payload?.invoice || null;
            })
            .addCase(createPayment.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    }
});

export const {
    clearPaymentError,
    clearPaymentData
} = paymentSlice.actions;

export default paymentSlice.reducer;
