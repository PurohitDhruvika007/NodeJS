
import api from "./api";

const ORDER_URL = "/orders";

const getOrders = async (params = {}) => {
    const response = await api.get(ORDER_URL, { params });
    return response.data;
};

const getOrderById = async (id) => {
    const response = await api.get(`${ORDER_URL}/${id}`);
    return response.data;
};

const createOrder = async (orderData) => {
    const response = await api.post(ORDER_URL, orderData);
    return response.data;
};

const updateOrder = async (id, orderData) => {
    const response = await api.patch(`${ORDER_URL}/${id}`, orderData);
    return response.data;
};

const cancelOrder = async (id) => {
    const response = await api.patch(`${ORDER_URL}/${id}/cancel`);
    return response.data;
};

const updateOrderStatus = async (id, status) => {
    const response = await api.patch(`${ORDER_URL}/${id}/status`, {
        status
    });
    return response.data;
};

const orderService = {
    getOrders,
    getOrderById,
    createOrder,
    updateOrder,
    cancelOrder,
    updateOrderStatus
};

export default orderService;
