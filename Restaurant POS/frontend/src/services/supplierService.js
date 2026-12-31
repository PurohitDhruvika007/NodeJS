import api from "./api";

const getSuppliers = async (filters = {}) => {
    const response = await api.get("/suppliers", {
        params: filters
    });

    return response.data;
};

const getSupplierById = async (supplierId) => {
    const response = await api.get(`/suppliers/${supplierId}`);

    return response.data;
};

const createSupplier = async (supplierData) => {
    const response = await api.post("/suppliers", supplierData);

    return response.data;
};

const updateSupplier = async (supplierId, supplierData) => {
    const response = await api.put(
        `/suppliers/${supplierId}`,
        supplierData
    );

    return response.data;
};

const updateSupplierStatus = async (supplierId, isActive) => {
    const response = await api.patch(
        `/suppliers/${supplierId}/status`,
        { isActive }
    );

    return response.data;
};

const supplierService = {
    getSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    updateSupplierStatus
};

export default supplierService;