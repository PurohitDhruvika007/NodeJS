
import api from "./api";

const getOrders = async (params = {}) => {
    const response = await api.get("/orders", { params });
    return response.data;
};

const getOrderById = async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
};

const createOrder = async (orderData) => {
    const response = await api.post("/orders", orderData);
    return response.data;
};

const updateOrder = async (id, orderData) => {
    const response = await api.patch(`/orders/${id}`, orderData);
    return response.data;
};

const updateOrderStatus = async (id, status) => {
    const response = await api.patch(`/orders/${id}/status`, {
        status
    });
    return response.data;
};

const updateKitchenItemStatus = async (orderId, itemId, status) => {
    const response = await api.patch(
        `/orders/${orderId}/kitchen-items/${itemId}/status`,
        { status }
    );

    return response.data;
};

const cancelOrder = async (id) => {
    const response = await api.patch(`/orders/${id}/cancel`);
    return response.data;
};

const orderService = {
    getOrders,
    getOrderById,
    createOrder,
    updateOrder,
    updateOrderStatus,
    updateKitchenItemStatus,
    cancelOrder
};

export default orderService;
