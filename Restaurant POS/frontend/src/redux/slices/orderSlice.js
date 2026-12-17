
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import orderService from "../../services/orderService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const extractOrder = (response) =>
    response?.order || response?.data?.order || response?.data || response;

const extractOrders = (response) =>
    response?.orders ||
    response?.data?.orders ||
    response?.data ||
    [];

export const fetchOrders = createAsyncThunk(
    "orders/fetchOrders",
    async (params = {}, thunkAPI) => {
        try {
            const response = await orderService.getOrders(params);
            return extractOrders(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchOrderById = createAsyncThunk(
    "orders/fetchOrderById",
    async (id, thunkAPI) => {
        try {
            const response = await orderService.getOrderById(id);
            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const createOrder = createAsyncThunk(
    "orders/createOrder",
    async (orderData, thunkAPI) => {
        try {
            const response = await orderService.createOrder(orderData);
            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const updateOrder = createAsyncThunk(
    "orders/updateOrder",
    async ({ id, orderData }, thunkAPI) => {
        try {
            const response = await orderService.updateOrder(id, orderData);
            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const updateOrderStatus = createAsyncThunk(
    "orders/updateOrderStatus",
    async ({ id, status }, thunkAPI) => {
        try {
            const response = await orderService.updateOrderStatus(id, status);
            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const updateKitchenItemStatus = createAsyncThunk(
    "orders/updateKitchenItemStatus",
    async ({ orderId, itemId, status }, thunkAPI) => {
        try {
            const response = await orderService.updateKitchenItemStatus(
                orderId,
                itemId,
                status
            );

            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const cancelOrder = createAsyncThunk(
    "orders/cancelOrder",
    async (id, thunkAPI) => {
        try {
            const response = await orderService.cancelOrder(id);
            return extractOrder(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    orders: [],
    selectedOrder: null,
    isLoading: false,
    isCreating: false,
    isUpdating: false,
    isCancelling: false,
    isError: false,
    isSuccess: false,
    message: "",
    latestFetchOrdersRequestId: null
};

const updateOrderInState = (state, updatedOrder) => {
    if (!updatedOrder?._id) return;

    const existingIndex = state.orders.findIndex(
        (order) => String(order._id) === String(updatedOrder._id)
    );

    if (existingIndex !== -1) {
        state.orders[existingIndex] = updatedOrder;
    }

    if (
        state.selectedOrder &&
        String(state.selectedOrder._id) === String(updatedOrder._id)
    ) {
        state.selectedOrder = updatedOrder;
    }
};

const orderSlice = createSlice({
    name: "orders",
    initialState,
    reducers: {
        clearSelectedOrder: (state) => {
            state.selectedOrder = null;
        },
        resetOrderStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearOrderState: () => initialState
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchOrders.pending, (state, action) => {
                state.isLoading = true;
                state.isError = false;
                state.latestFetchOrdersRequestId = action.meta.requestId;
            })
            .addCase(fetchOrders.fulfilled, (state, action) => {
                if (
                    state.latestFetchOrdersRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.isLoading = false;
                state.latestFetchOrdersRequestId = null;

                const fetchedOrders = Array.isArray(action.payload)
                    ? action.payload
                    : [];

                state.orders = fetchedOrders;

                if (state.selectedOrder?._id) {
                    const refreshedSelectedOrder = fetchedOrders.find(
                        (order) =>
                            String(order._id) ===
                            String(state.selectedOrder._id)
                    );

                    if (refreshedSelectedOrder) {
                        state.selectedOrder = refreshedSelectedOrder;
                    }
                }
            })
            .addCase(fetchOrders.rejected, (state, action) => {
                if (
                    state.latestFetchOrdersRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.isLoading = false;
                state.latestFetchOrdersRequestId = null;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchOrderById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
            })
            .addCase(fetchOrderById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedOrder = action.payload;
                updateOrderInState(state, action.payload);
            })
            .addCase(fetchOrderById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createOrder.pending, (state) => {
                state.isCreating = true;
                state.isError = false;
            })
            .addCase(createOrder.fulfilled, (state, action) => {
                state.isCreating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;

                state.orders = [
                    action.payload,
                    ...state.orders.filter(
                        (order) =>
                            String(order._id) !== String(action.payload?._id)
                    )
                ];
            })
            .addCase(createOrder.rejected, (state, action) => {
                state.isCreating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateOrder.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(updateOrder.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;
                updateOrderInState(state, action.payload);
            })
            .addCase(updateOrder.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateOrderStatus.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(updateOrderStatus.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;
                updateOrderInState(state, action.payload);
            })
            .addCase(updateOrderStatus.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateKitchenItemStatus.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
            })
            .addCase(updateKitchenItemStatus.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;
                updateOrderInState(state, action.payload);
            })
            .addCase(updateKitchenItemStatus.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(cancelOrder.pending, (state) => {
                state.isCancelling = true;
                state.isError = false;
            })
            .addCase(cancelOrder.fulfilled, (state, action) => {
                state.isCancelling = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;
                updateOrderInState(state, action.payload);
            })
            .addCase(cancelOrder.rejected, (state, action) => {
                state.isCancelling = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    clearSelectedOrder,
    resetOrderStatus,
    clearOrderState
} = orderSlice.actions;

export default orderSlice.reducer;
