
import api from "./api";

const getDishes = async (filters = {}) => {
    const response = await api.get("/dishes", {
        params: filters
    });

    return response.data;
};

const getDishById = async (dishId) => {
    const response = await api.get(`/dishes/${dishId}`);

    return response.data;
};

const createDish = async (dishData) => {
    const formData = new FormData();

    Object.entries(dishData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value);
        }
    });

    const response = await api.post("/dishes", formData);

    return response.data;
};

const updateDish = async (dishId, dishData) => {
    const formData = new FormData();

    Object.entries(dishData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value);
        }
    });

    const response = await api.put(
        `/dishes/${dishId}`,
        formData
    );

    return response.data;
};

const updateDishAvailability = async (dishId, isAvailable) => {
    const response = await api.patch(
        `/dishes/${dishId}/availability`,
        { isAvailable }
    );

    return response.data;
};

const deleteDish = async (dishId) => {
    const response = await api.delete(`/dishes/${dishId}`);

    return response.data;
};

const dishService = {
    getDishes,
    getDishById,
    createDish,
    updateDish,
    updateDishAvailability,
    deleteDish
};

export default dishService;
