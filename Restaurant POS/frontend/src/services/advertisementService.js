
import api from "./api";

const UPLOAD_TIMEOUT = 5 * 60 * 1000;

const createFormData = (data) => {
    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value);
        }
    });

    return formData;
};

const advertisementService = {
    getAdvertisements: async () => {
        const response = await api.get("/advertisements");
        return response.data;
    },

    getPublicAdvertisements: async () => {
        const response = await api.get("/advertisements/public");
        return response.data;
    },

    createAdvertisement: async (data) => {
        const response = await api.post(
            "/advertisements",
            createFormData(data),
            { timeout: UPLOAD_TIMEOUT }
        );

        return response.data;
    },

    updateAdvertisement: async (id, data) => {
        const response = await api.patch(
            `/advertisements/${id}`,
            createFormData(data),
            { timeout: UPLOAD_TIMEOUT }
        );

        return response.data;
    },

    deleteAdvertisement: async (id) => {
        const response = await api.delete(`/advertisements/${id}`);
        return response.data;
    }
};

export const {
    getAdvertisements,
    getPublicAdvertisements,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement
} = advertisementService;

export default advertisementService;
