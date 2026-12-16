
import api from "./api";

const USER_URL = "/users";

// Get all users
const getUsers = async (params = {}) => {
    const response = await api.get(USER_URL, { params });
    return response.data;
};

// Get user by ID
const getUserById = async (id) => {
    const response = await api.get(`${USER_URL}/${id}`);
    return response.data;
};

// Create Manager, Employee or Kitchen
const createUser = async (userData) => {
    const response = await api.post(USER_URL, userData);
    return response.data;
};

// Update user details and role
const updateUser = async (id, userData) => {
    const response = await api.put(`${USER_URL}/${id}`, userData);
    return response.data;
};

// Activate or deactivate user
const updateUserStatus = async (id, isActive) => {
    const response = await api.patch(`${USER_URL}/${id}/status`, {
        isActive
    });

    return response.data;
};

// Delete user
const deleteUser = async (id) => {
    const response = await api.delete(`${USER_URL}/${id}`);
    return response.data;
};

const userService = {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser
};

export default userService;
