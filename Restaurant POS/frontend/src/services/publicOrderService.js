
import api from "./api";

const createPublicOrder = async (orderData) => {
    const response = await api.post("/public-orders", orderData);
    return response.data;
};

const publicOrderService = {
    createPublicOrder
};

export default publicOrderService;
