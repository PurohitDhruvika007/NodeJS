
const DEFAULT_TITLE = "restaurant";
const DEFAULT_FAVICON = "/favicon.svg";

export const applyRestaurantBranding = (settings = {}) => {
    const restaurantName =
        settings.name?.trim() || DEFAULT_TITLE;

    const restaurantLogo =
        settings.logo?.trim() || DEFAULT_FAVICON;

    document.title = restaurantName;

    let favicon = document.querySelector("link[rel~='icon']");

    if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        document.head.appendChild(favicon);
    }

    favicon.href = restaurantLogo;
};
