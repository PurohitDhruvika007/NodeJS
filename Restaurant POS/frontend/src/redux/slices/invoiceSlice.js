
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import invoiceService from "../../services/invoiceService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

const getInvoicesFromResponse = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.invoices)) {
        return data.invoices;
    }

    if (Array.isArray(data?.data?.invoices)) {
        return data.data.invoices;
    }

    if (Array.isArray(data?.data)) {
        return data.data;
    }

    return [];
};

const getInvoiceFromResponse = (response) => {
    const data = response?.data ?? response;

    const invoice =
        data?.invoice ||
        data?.data?.invoice ||
        data?.data ||
        data;

    if (!invoice || typeof invoice !== "object") {
        return null;
    }

    const restaurantSettings =
        data?.restaurantSettings ||
        data?.settings ||
        invoice?.restaurantSettings ||
        invoice?.settings ||
        {};

    return {
        ...invoice,
        restaurantSettings
    };
};

export const fetchInvoices = createAsyncThunk(
    "invoices/fetchInvoices",
    async (filters = {}, thunkAPI) => {
        try {
            const response = await invoiceService.getInvoices(filters);

            return getInvoicesFromResponse(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

export const fetchInvoiceById = createAsyncThunk(
    "invoices/fetchInvoiceById",
    async (invoiceId, thunkAPI) => {
        try {
            const response = await invoiceService.getInvoiceById(invoiceId);

            return getInvoiceFromResponse(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error)
            );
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

const invoiceSlice = createSlice({
    name: "invoices",
    initialState,

    reducers: {
        clearSelectedInvoice: (state) => {
            state.selectedInvoice = null;
            state.isError = false;
            state.message = "";
        },

        clearInvoiceState: () => initialState,

        clearInvoiceError: (state) => {
            state.isError = false;
            state.message = "";
        }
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
                state.invoices = action.payload;
            })

            .addCase(fetchInvoices.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message =
                    action.payload || "Failed to load invoices.";
            })

            .addCase(fetchInvoiceById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
                state.selectedInvoice = null;
            })

            .addCase(fetchInvoiceById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedInvoice = action.payload;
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
    clearInvoiceState,
    clearInvoiceError
} = invoiceSlice.actions;

export default invoiceSlice.reducer;
