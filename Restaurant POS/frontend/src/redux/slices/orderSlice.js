
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import orderService from "../../services/orderService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

const getOrderData = (response) => {
    return response?.order || response?.data?.order || response?.data || response;
};

const getOrdersData = (response) => {
    return response?.orders || response?.data?.orders || [];
};

export const fetchOrders = createAsyncThunk(
    "orders/fetchOrders",
    async (params = {}, thunkAPI) => {
        try {
            const response = await orderService.getOrders(params);
            return getOrdersData(response);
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
            return getOrderData(response);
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
            return getOrderData(response);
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
            return getOrderData(response);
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
            return getOrderData(response);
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
            return getOrderData(response);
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
    message: ""
};

const orderSlice = createSlice({
    name: "orders",
    initialState,
    reducers: {
        resetOrderStatus: (state) => {
            state.isLoading = false;
            state.isCreating = false;
            state.isUpdating = false;
            state.isCancelling = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearSelectedOrder: (state) => {
            state.selectedOrder = null;
        },
        clearOrders: (state) => {
            state.orders = [];
            state.selectedOrder = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Fetch orders
            .addCase(fetchOrders.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchOrders.fulfilled, (state, action) => {
                state.isLoading = false;
                state.orders = action.payload;
            })
            .addCase(fetchOrders.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Fetch single order
            .addCase(fetchOrderById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchOrderById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedOrder = action.payload;
            })
            .addCase(fetchOrderById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Create order
            .addCase(createOrder.pending, (state) => {
                state.isCreating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createOrder.fulfilled, (state, action) => {
                state.isCreating = false;
                state.isSuccess = true;

                if (action.payload) {
                    state.orders.unshift(action.payload);
                    state.selectedOrder = action.payload;
                }

                state.message = "Order created successfully.";
            })
            .addCase(createOrder.rejected, (state, action) => {
                state.isCreating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update order
            .addCase(updateOrder.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateOrder.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;

                const updatedOrder = action.payload;

                if (updatedOrder?._id) {
                    const index = state.orders.findIndex(
                        (order) => order._id === updatedOrder._id
                    );

                    if (index !== -1) {
                        state.orders[index] = updatedOrder;
                    }

                    state.selectedOrder = updatedOrder;
                }

                state.message = "Order updated successfully.";
            })
            .addCase(updateOrder.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Cancel order
            .addCase(cancelOrder.pending, (state) => {
                state.isCancelling = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(cancelOrder.fulfilled, (state, action) => {
                state.isCancelling = false;
                state.isSuccess = true;

                const cancelledOrder = action.payload;

                if (cancelledOrder?._id) {
                    const index = state.orders.findIndex(
                        (order) => order._id === cancelledOrder._id
                    );

                    if (index !== -1) {
                        state.orders[index] = cancelledOrder;
                    }

                    state.selectedOrder = cancelledOrder;
                }

                state.message = "Order cancelled successfully.";
            })
            .addCase(cancelOrder.rejected, (state, action) => {
                state.isCancelling = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update order status
            .addCase(updateOrderStatus.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateOrderStatus.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;

                const updatedOrder = action.payload;

                if (updatedOrder?._id) {
                    const index = state.orders.findIndex(
                        (order) => order._id === updatedOrder._id
                    );

                    if (index !== -1) {
                        state.orders[index] = updatedOrder;
                    }

                    state.selectedOrder = updatedOrder;
                }

                state.message = "Order status updated successfully.";
            })
            .addCase(updateOrderStatus.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    resetOrderStatus,
    clearSelectedOrder,
    clearOrders
} = orderSlice.actions;

export default orderSlice.reducer;
