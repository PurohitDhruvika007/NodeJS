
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

const superAdminAdvertisementService = {
    getAdvertisements: async (restaurantId) => {
        const response = await api.get(
            `/super-admin/advertisements/${restaurantId}`
        );

        return response.data;
    },

    createAdvertisement: async (restaurantId, data) => {
        const response = await api.post(
            `/super-admin/advertisements/${restaurantId}`,
            createFormData(data),
            { timeout: UPLOAD_TIMEOUT }
        );

        return response.data;
    },

    updateAdvertisement: async (restaurantId, id, data) => {
        const response = await api.patch(
            `/super-admin/advertisements/${restaurantId}/${id}`,
            createFormData(data),
            { timeout: UPLOAD_TIMEOUT }
        );

        return response.data;
    },

    deleteAdvertisement: async (restaurantId, id) => {
        const response = await api.delete(
            `/super-admin/advertisements/${restaurantId}/${id}`
        );

        return response.data;
    }
};

export const {
    getAdvertisements,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement
} = superAdminAdvertisementService;

export default superAdminAdvertisementService;
