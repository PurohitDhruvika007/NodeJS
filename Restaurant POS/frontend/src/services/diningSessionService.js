
import api from "./api";

const SESSION_URL = "/sessions";

const openSession = async (sessionData) => {
    const response = await api.post(
        `${SESSION_URL}/open`,
        sessionData
    );

    return response.data;
};

const getActiveSessions = async () => {
    const response = await api.get(
        `${SESSION_URL}/active`
    );

    return response.data;
};

const getSessionById = async (id) => {
    const response = await api.get(
        `${SESSION_URL}/${id}`
    );

    return response.data;
};

const closeSession = async (id) => {
    const response = await api.patch(
        `${SESSION_URL}/${id}/close`
    );

    return response.data;
};

const diningSessionService = {
    openSession,
    getActiveSessions,
    getSessionById,
    closeSession
};

export default diningSessionService;
