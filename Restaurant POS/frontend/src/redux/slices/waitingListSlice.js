
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import waitingListService from "../../services/waitingListService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const getWaitingListData = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.waitingList)) return response.waitingList;
    if (Array.isArray(response?.data?.waitingList)) {
        return response.data.waitingList;
    }
    return [];
};

const fetchWaitingList = createAsyncThunk(
    "waitingList/fetch",
    async (_, thunkAPI) => {
        try {
            return await waitingListService.getWaitingList();
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const addWaitingListEntry = createAsyncThunk(
    "waitingList/add",
    async (customerData, thunkAPI) => {
        try {
            return await waitingListService.addToWaitingList(customerData);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const updateWaitingListStatus = createAsyncThunk(
    "waitingList/updateStatus",
    async ({ id, status, tableId }, thunkAPI) => {
        try {
            return await waitingListService.updateWaitingListStatus(
                id,
                status,
                tableId
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    waitingList: [],
    isLoading: false,
    isAdding: false,
    isUpdating: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const waitingListSlice = createSlice({
    name: "waitingList",
    initialState,
    reducers: {
        resetWaitingListStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },

        clearWaitingList: (state) => {
            state.waitingList = [];
            state.isLoading = false;
            state.isAdding = false;
            state.isUpdating = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        }
    },
    extraReducers: (builder) => {
        builder
            // Fetch Waiting List
            .addCase(fetchWaitingList.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchWaitingList.fulfilled, (state, action) => {
                state.isLoading = false;
                state.waitingList = getWaitingListData(action.payload);
            })
            .addCase(fetchWaitingList.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload || "Unable to load waiting list.";
            })

            // Add Customer
            .addCase(addWaitingListEntry.pending, (state) => {
                state.isAdding = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(addWaitingListEntry.fulfilled, (state, action) => {
                state.isAdding = false;
                state.isSuccess = true;
                state.message =
                    action.payload?.message ||
                    "Customer added to waiting list successfully.";

                const entry = action.payload?.waitingList;

                if (entry?._id) {
                    state.waitingList.push(entry);
                    state.waitingList.sort(
                        (a, b) => a.queuePosition - b.queuePosition
                    );
                }
            })
            .addCase(addWaitingListEntry.rejected, (state, action) => {
                state.isAdding = false;
                state.isError = true;
                state.message = action.payload || "Unable to add customer.";
            })

            // Update Customer Status
            .addCase(updateWaitingListStatus.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateWaitingListStatus.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.message =
                    action.payload?.message ||
                    "Waiting-list status updated successfully.";

                const updatedEntry = action.payload?.waitingList;

                if (updatedEntry?._id) {
                    if (
                        ["Cancelled", "Seated"].includes(updatedEntry.status)
                    ) {
                        state.waitingList = state.waitingList.filter(
                            (entry) => entry._id !== updatedEntry._id
                        );
                    } else {
                        state.waitingList = state.waitingList.map((entry) =>
                            entry._id === updatedEntry._id
                                ? { ...entry, ...updatedEntry }
                                : entry
                        );
                    }
                }
            })
            .addCase(updateWaitingListStatus.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to update waiting-list status.";
            });
    }
});

export const {
    resetWaitingListStatus,
    clearWaitingList
} = waitingListSlice.actions;

export {
    fetchWaitingList,
    addWaitingListEntry,
    updateWaitingListStatus
};

export default waitingListSlice.reducer;
