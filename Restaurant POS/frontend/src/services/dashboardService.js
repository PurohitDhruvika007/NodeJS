
import api from "./api";

const getManagerDashboard = async () => {
    const response = await api.get("/dashboard/manager");
    return response.data;
};

const getEmployeeDashboard = async () => {
    const response = await api.get("/dashboard/employee");
    return response.data;
};

const dashboardService = {
    getManagerDashboard,
    getEmployeeDashboard
};

export default dashboardService;
