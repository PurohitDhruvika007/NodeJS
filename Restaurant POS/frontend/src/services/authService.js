
import api from "./api";

const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
};

const logout = async () => {
    const response = await api.post("/auth/logout");
    return response.data;
};

const getMe = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};

const changePassword = async (passwordData) => {
    const response = await api.put(
        "/auth/change-password",
        passwordData
    );
    return response.data;
};

const authService = {
    login,
    logout,
    getMe,
    changePassword
};

export default authService;
