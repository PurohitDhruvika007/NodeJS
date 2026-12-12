import api from "./api";

const USER_URL = "/users";

const getUsers = async (params = {}) => {
    const response = await api.get(USER_URL, { params });
    return response.data;
};

const getUserById = async (id) => {
    const response = await api.get(`${USER_URL}/${id}`);
    return response.data;
};

const createUser = async (userData) => {
    const response = await api.post(USER_URL, userData);
    return response.data;
};

const updateUser = async (id, userData) => {
    const response = await api.put(`${USER_URL}/${id}`, userData);
    return response.data;
};

const deleteUser = async (id) => {
    const response = await api.delete(`${USER_URL}/${id}`);
    return response.data;
};

const userService = {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser
};

export default userService;