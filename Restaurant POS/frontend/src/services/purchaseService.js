import api from "./api";

const getPurchases = async (filters = {}) => {
    const response = await api.get("/purchases", {
        params: filters
    });

    return response.data;
};

const getPurchaseById = async (purchaseId) => {
    const response = await api.get(`/purchases/${purchaseId}`);

    return response.data;
};

const createPurchase = async (purchaseData) => {
    const response = await api.post("/purchases", purchaseData);

    return response.data;
};

const addPurchasePayment = async (purchaseId, paymentData) => {
    const response = await api.post(
        `/purchases/${purchaseId}/payment`,
        paymentData
    );

    return response.data;
};

const cancelPurchase = async (purchaseId) => {
    const response = await api.patch(
        `/purchases/${purchaseId}/cancel`
    );

    return response.data;
};

const purchaseService = {
    getPurchases,
    getPurchaseById,
    createPurchase,
    addPurchasePayment,
    cancelPurchase
};

export default purchaseService;