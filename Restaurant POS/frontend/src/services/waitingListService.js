
import api from "./api";

const WAITING_LIST_URL = "/waiting-list";

const getWaitingList = async () => {
    const response = await api.get(WAITING_LIST_URL);
    return response.data;
};

const addToWaitingList = async (customerData) => {
    const response = await api.post(WAITING_LIST_URL, customerData);
    return response.data;
};

const updateWaitingListStatus = async (id, status, tableId) => {
    const response = await api.patch(
        `${WAITING_LIST_URL}/${id}/status`,
        {
            status,
            ...(tableId ? { tableId } : {})
        }
    );

    return response.data;
};

const waitingListService = {
    getWaitingList,
    addToWaitingList,
    updateWaitingListStatus
};

export default waitingListService;
