import { useEffect } from "react";
import api from "../../services/api";
import { applyRestaurantBranding } from "../../utils/restaurantBranding";

function RestaurantBranding() {
    useEffect(() => {
        let isMounted = true;

        const fetchRestaurantBranding = async () => {
            try {
                const response = await api.get("/restaurant-settings");

                if (!isMounted) return;

                const settings = response.data?.settings || {};

                applyRestaurantBranding(settings);
            } catch (error) {
                console.error(
                    "Unable to load restaurant branding:",
                    error.response?.data?.message || error.message
                );
            }
        };

        fetchRestaurantBranding();

        return () => {
            isMounted = false;
        };
    }, []);

    return null;
}

export default RestaurantBranding;