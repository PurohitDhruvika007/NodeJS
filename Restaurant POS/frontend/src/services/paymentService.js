
import api from "./api";

const getPayments = async (filters = {}) => {
    const response = await api.get("/payments", {
        params: filters
    });

    return response.data;
};

const refundPayment = async (paymentId) => {
    const response = await api.patch(
        `/payments/${paymentId}/refund`
    );

    return response.data;
};

const paymentService = {
    getPayments,
    refundPayment
};

export default paymentService;
