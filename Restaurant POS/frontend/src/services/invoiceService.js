import api from "./api";

const INVOICE_URL = "/invoices";

const getInvoices = async (filters = {}) => {
    const response = await api.get(INVOICE_URL, {
        params: filters
    });

    return response.data;
};

const getInvoiceById = async (invoiceId) => {
    const response = await api.get(`${INVOICE_URL}/${invoiceId}`);

    return response.data;
};

const invoiceService = {
    getInvoices,
    getInvoiceById
};

export default invoiceService;