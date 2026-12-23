
import { useEffect } from "react";
import { useSelector } from "react-redux";

import api from "../../services/api";
import { applyRestaurantBranding } from "../../utils/restaurantBranding";

function RestaurantBranding() {
    const user = useSelector((state) => state.auth.user);

    useEffect(() => {
        let isMounted = true;

        const queryRestaurantId = new URLSearchParams(
            window.location.search
        ).get("restaurantId");

        const restaurantId =
            queryRestaurantId ||
            user?.restaurant?._id ||
            user?.restaurant;

        if (!restaurantId) {
            return () => {
                isMounted = false;
            };
        }

        const fetchRestaurantBranding = async () => {
            try {
                const response = await api.get(
                    "/restaurant-settings",
                    {
                        params: { restaurantId }
                    }
                );

                if (!isMounted) return;

                const settings = response.data?.settings || {};

                applyRestaurantBranding(settings);
            } catch (error) {
                if (!isMounted) return;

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
    }, [user]);

    return null;
}

export default RestaurantBranding;
