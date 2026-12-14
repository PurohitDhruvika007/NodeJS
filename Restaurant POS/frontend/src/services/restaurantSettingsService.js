
import api from "./api";

const getRestaurantSettings = async () => {
    const response = await api.get("/restaurant-settings");
    return response.data.settings;
};

const restaurantSettingsService = {
    getRestaurantSettings
};

export default restaurantSettingsService;
