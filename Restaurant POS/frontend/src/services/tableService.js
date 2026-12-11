
import api from "./api";

const TABLE_URL = "/tables";

const getTables = async (params = {}) => {
    const response = await api.get(TABLE_URL, { params });
    return response.data;
};

const getTableById = async (id) => {
    const response = await api.get(`${TABLE_URL}/${id}`);
    return response.data;
};

const createTable = async (tableData) => {
    const response = await api.post(TABLE_URL, tableData);
    return response.data;
};

const updateTable = async (id, tableData) => {
    const response = await api.put(`${TABLE_URL}/${id}`, tableData);
    return response.data;
};

const updateTableStatus = async (id, status) => {
    const response = await api.patch(`${TABLE_URL}/${id}/status`, {
        status
    });

    return response.data;
};

const deleteTable = async (id) => {
    const response = await api.delete(`${TABLE_URL}/${id}`);
    return response.data;
};

const tableService = {
    getTables,
    getTableById,
    createTable,
    updateTable,
    updateTableStatus,
    deleteTable
};

export default tableService;
