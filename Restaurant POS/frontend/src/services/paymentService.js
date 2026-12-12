
import api from "./api";

const createPayment = async (paymentData) => {
    const response = await api.post("/payments", paymentData);
    return response.data;
};

const paymentService = {
    createPayment
};

export default paymentService;
