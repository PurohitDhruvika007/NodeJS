import api from "./api";

const getInventoryItems = async (filters = {}) => {
    const response = await api.get("/inventory", {
        params: filters
    });

    return response.data;
};

const getInventoryItemById = async (itemId) => {
    const response = await api.get(`/inventory/${itemId}`);

    return response.data;
};

const createInventoryItem = async (itemData) => {
    const response = await api.post("/inventory", itemData);

    return response.data;
};

const updateInventoryItem = async (itemId, itemData) => {
    const response = await api.patch(`/inventory/${itemId}`, itemData);

    return response.data;
};

const deleteInventoryItem = async (itemId) => {
    const response = await api.delete(`/inventory/${itemId}`);

    return response.data;
};

const manageStock = async (itemId, stockData) => {
    const response = await api.post(
        `/inventory/${itemId}/stock`,
        stockData
    );

    return response.data;
};

const getStockHistory = async (filters = {}) => {
    const response = await api.get("/inventory/history", {
        params: filters
    });

    return response.data;
};

const getInventoryCategories = async () => {
    const response = await api.get("/inventory/categories");

    return response.data;
};

const inventoryService = {
    getInventoryItems,
    getInventoryItemById,
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    manageStock,
    getStockHistory,
    getInventoryCategories
};

export default inventoryService;