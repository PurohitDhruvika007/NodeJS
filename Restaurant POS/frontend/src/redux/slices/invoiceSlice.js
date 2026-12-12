import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import invoiceService from "../../services/invoiceService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

export const fetchInvoices = createAsyncThunk(
    "invoices/fetchInvoices",
    async (filters = {}, thunkAPI) => {
        try {
            return await invoiceService.getInvoices(filters);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchInvoiceById = createAsyncThunk(
    "invoices/fetchInvoiceById",
    async (invoiceId, thunkAPI) => {
        try {
            return await invoiceService.getInvoiceById(invoiceId);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    invoices: [],
    selectedInvoice: null,
    isLoading: false,
    isError: false,
    message: ""
};

const getInvoice = (payload) => {
    return payload?.invoice || payload?.data?.invoice || payload?.data || payload;
};

const invoiceSlice = createSlice({
    name: "invoices",
    initialState,
    reducers: {
        clearSelectedInvoice: (state) => {
            state.selectedInvoice = null;
            state.isError = false;
            state.message = "";
        },
        clearInvoiceState: () => initialState
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchInvoices.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchInvoices.fulfilled, (state, action) => {
                state.isLoading = false;
                state.invoices =
                    action.payload?.invoices ||
                    action.payload?.data?.invoices ||
                    [];
            })
            .addCase(fetchInvoices.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload || "Failed to load invoices.";
            })

            .addCase(fetchInvoiceById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
                state.selectedInvoice = null;
            })
            .addCase(fetchInvoiceById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedInvoice = getInvoice(action.payload);
            })
            .addCase(fetchInvoiceById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message =
                    action.payload || "Failed to load invoice details.";
            });
    }
});

export const {
    clearSelectedInvoice,
    clearInvoiceState
} = invoiceSlice.actions;

export default invoiceSlice.reducer;