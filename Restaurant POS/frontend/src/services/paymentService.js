
import api from "./api";

const PAYMENT_URL = "/payments";

// Get payments
const getPayments = async (params = {}) => {
    const response = await api.get(PAYMENT_URL, {
        params
    });

    return response.data;
};

// Create one full payment for an order
const createPayment = async (paymentData) => {
    const response = await api.post(
        PAYMENT_URL,
        paymentData
    );

    return response.data;
};

// Refund payment (Manager only)
const refundPayment = async (paymentId, refundData = {}) => {
    const response = await api.patch(
        `${PAYMENT_URL}/${paymentId}/refund`,
        refundData
    );

    return response.data;
};

const paymentService = {
    getPayments,
    createPayment,
    refundPayment
};

export default paymentService;
