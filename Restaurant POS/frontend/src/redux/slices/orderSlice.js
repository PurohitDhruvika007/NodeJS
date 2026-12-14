
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import orderService from "../../services/orderService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const extractOrder = (response) =>
    response?.order ||
    response?.data?.order ||
    response?.data ||
    response;

const extractOrders = (response) => {
    const orders =
        response?.orders ||
        response?.data?.orders ||
        response?.data ||
        response;

    return Array.isArray(orders) ? orders : [];
};

const updateOrderInList = (orders, updatedOrder) => {
    if (!updatedOrder?._id) return orders;

    const exists = orders.some(
        (order) => order._id === updatedOrder._id
    );

    if (!exists) return orders;

    return orders.map((order) =>
        order._id === updatedOrder._id ? updatedOrder : order
    );
};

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
            const order = extractOrder(response);

            if (!order?._id) {
                return thunkAPI.rejectWithValue(
                    "Order details could not be loaded."
                );
            }

            return order;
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
            const order = extractOrder(response);

            if (!order?._id) {
                return thunkAPI.rejectWithValue(
                    "Order creation response is invalid."
                );
            }

            return order;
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
            const order = extractOrder(response);

            if (!order?._id) {
                return thunkAPI.rejectWithValue(
                    "Updated order response is invalid."
                );
            }

            return order;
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
            const order = extractOrder(response);

            if (!order?._id) {
                return thunkAPI.rejectWithValue(
                    "Order status response is invalid."
                );
            }

            return order;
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
            const order = extractOrder(response);

            if (!order?._id) {
                return thunkAPI.rejectWithValue(
                    "Cancelled order response is invalid."
                );
            }

            return order;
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
        clearSelectedOrder: (state) => {
            state.selectedOrder = null;
        },

        resetOrderStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },

        clearOrderState: () => ({ ...initialState })
    },

    extraReducers: (builder) => {
        builder
            /* Fetch all orders */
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
                state.message = action.payload || "Unable to load orders.";
            })

            /* Fetch single order */
            .addCase(fetchOrderById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
                state.selectedOrder = null;
            })
            .addCase(fetchOrderById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedOrder = action.payload;

                state.orders = updateOrderInList(
                    state.orders,
                    action.payload
                );
            })
            .addCase(fetchOrderById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.selectedOrder = null;
                state.message =
                    action.payload || "Unable to load order details.";
            })

            /* Create order */
            .addCase(createOrder.pending, (state) => {
                state.isCreating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createOrder.fulfilled, (state, action) => {
                state.isCreating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;

                state.orders = [
                    action.payload,
                    ...state.orders.filter(
                        (order) => order._id !== action.payload._id
                    )
                ];
            })
            .addCase(createOrder.rejected, (state, action) => {
                state.isCreating = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to create order.";
            })

            /* Update order items */
            .addCase(updateOrder.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateOrder.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;

                state.orders = updateOrderInList(
                    state.orders,
                    action.payload
                );
            })
            .addCase(updateOrder.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to update order.";
            })

            /* Update order status */
            .addCase(updateOrderStatus.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateOrderStatus.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;

                state.orders = updateOrderInList(
                    state.orders,
                    action.payload
                );
            })
            .addCase(updateOrderStatus.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to update order status.";
            })

            /* Cancel order */
            .addCase(cancelOrder.pending, (state) => {
                state.isCancelling = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(cancelOrder.fulfilled, (state, action) => {
                state.isCancelling = false;
                state.isSuccess = true;
                state.selectedOrder = action.payload;

                state.orders = updateOrderInList(
                    state.orders,
                    action.payload
                );
            })
            .addCase(cancelOrder.rejected, (state, action) => {
                state.isCancelling = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to cancel order.";
            });
    }
});

export const {
    clearSelectedOrder,
    resetOrderStatus,
    clearOrderState
} = orderSlice.actions;

export default orderSlice.reducer;
