
import api from "./api";

const getManagerDashboard = async (filters = {}) => {
    const response = await api.get("/dashboard/manager", {
        params: filters
    });

    return response.data;
};

const getEmployeeDashboard = async (filters = {}) => {
    const response = await api.get("/dashboard/employee", {
        params: filters
    });

    return response.data;
};

const dashboardService = {
    getManagerDashboard,
    getEmployeeDashboard
};

export default dashboardService;
