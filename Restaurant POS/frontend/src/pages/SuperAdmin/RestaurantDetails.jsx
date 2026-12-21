
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    ArrowLeft,
    Store,
    UserRound,
    Mail,
    Phone,
    MapPin,
    CalendarDays,
    CreditCard,
    RefreshCw
} from "lucide-react";

import {
    fetchRestaurantById,
    clearSelectedRestaurant
} from "../../redux/slices/restaurantSlice";

import "./RestaurantDetails.css";

const RestaurantDetails = () => {
    const { id } = useParams();
    const dispatch = useDispatch();

    const {
        selectedRestaurant,
        isLoading,
        error
    } = useSelector((state) => state.restaurants);

    useEffect(() => {
        dispatch(fetchRestaurantById(id));

        return () => {
            dispatch(clearSelectedRestaurant());
        };
    }, [dispatch, id]);

    const restaurant = selectedRestaurant?.restaurant || selectedRestaurant;

    const getValue = (value) => {
        if (value === undefined || value === null || value === "") {
            return "Not available";
        }

        return value;
    };

    const getDate = (value) => {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "Not available";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const status = restaurant?.status ||
        (restaurant?.isActive ? "Active" : "Suspended");

    const isActive = String(status).toLowerCase() === "active";

    const owner = restaurant?.owner || {};

    const subscription = restaurant?.subscription || {};

    if (isLoading) {
        return (
            <div className="sa-restaurant-details-loading">
                <div className="sa-details-spinner"></div>
                <p>Loading restaurant details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="sa-restaurant-details-page">
                <Link
                    to="/super-admin/restaurants"
                    className="sa-details-back"
                >
                    <ArrowLeft size={17} />
                    Back to Restaurants
                </Link>

                <div className="sa-details-error">
                    {typeof error === "string"
                        ? error
                        : error.message || "Unable to load restaurant details."}
                </div>

                <button
                    className="sa-details-retry"
                    onClick={() => dispatch(fetchRestaurantById(id))}
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
            </div>
        );
    }

    if (!restaurant) {
        return (
            <div className="sa-restaurant-details-page">
                <Link
                    to="/super-admin/restaurants"
                    className="sa-details-back"
                >
                    <ArrowLeft size={17} />
                    Back to Restaurants
                </Link>

                <div className="sa-details-empty">
                    Restaurant details not found.
                </div>
            </div>
        );
    }

    return (
        <div className="sa-restaurant-details-page">
            <Link
                to="/super-admin/restaurants"
                className="sa-details-back"
            >
                <ArrowLeft size={17} />
                Back to Restaurants
            </Link>

            <div className="sa-details-heading">
                <div>
                    <h1>Restaurant Details</h1>
                    <p>View restaurant and account information.</p>
                </div>

                <span
                    className={`sa-details-status ${isActive ? "active" : "suspended"
                        }`}
                >
                    {status}
                </span>
            </div>

            <div className="sa-details-overview">
                <div className="sa-details-restaurant-icon">
                    <Store size={28} />
                </div>

                <div className="sa-details-overview-info">
                    <h2>
                        {restaurant.restaurantName ||
                            restaurant.name ||
                            "Unnamed Restaurant"}
                    </h2>

                    <p>
                        {getValue(restaurant.email)}
                    </p>

                    <span>
                        Restaurant ID: {restaurant._id}
                    </span>
                </div>
            </div>

            <div className="sa-details-grid">
                <section className="sa-details-card">
                    <div className="sa-details-card-heading">
                        <Store size={18} />
                        <h3>Restaurant Information</h3>
                    </div>

                    <div className="sa-details-info-list">
                        <div className="sa-details-info-item">
                            <span>Restaurant Name</span>
                            <strong>
                                {getValue(
                                    restaurant.restaurantName ||
                                    restaurant.name
                                )}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Email Address</span>
                            <strong>{getValue(restaurant.email)}</strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Phone Number</span>
                            <strong>{getValue(restaurant.phone)}</strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Address</span>
                            <strong>
                                {getValue(
                                    restaurant.address?.fullAddress ||
                                    restaurant.address
                                )}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>City</span>
                            <strong>
                                {getValue(restaurant.city)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>GSTIN</span>
                            <strong>{getValue(restaurant.gstin)}</strong>
                        </div>
                    </div>
                </section>

                <section className="sa-details-card">
                    <div className="sa-details-card-heading">
                        <UserRound size={18} />
                        <h3>Owner Information</h3>
                    </div>

                    <div className="sa-details-info-list">
                        <div className="sa-details-info-item">
                            <span>Owner Name</span>
                            <strong>
                                {getValue(
                                    restaurant.ownerName ||
                                    owner.name ||
                                    owner.fullName
                                )}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Email Address</span>
                            <strong>
                                {getValue(owner.email)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Phone Number</span>
                            <strong>
                                {getValue(owner.phone)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Account Status</span>
                            <strong>
                                {getValue(owner.isActive === undefined
                                    ? "Not available"
                                    : owner.isActive ? "Active" : "Inactive")}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="sa-details-card">
                    <div className="sa-details-card-heading">
                        <CreditCard size={18} />
                        <h3>Subscription Information</h3>
                    </div>

                    <div className="sa-details-info-list">
                        <div className="sa-details-info-item">
                            <span>Plan Name</span>
                            <strong>
                                {getValue(
                                    subscription.planName ||
                                    subscription.plan?.name
                                )}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Subscription Status</span>
                            <strong>
                                {getValue(subscription.status)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Start Date</span>
                            <strong>
                                {getDate(subscription.startDate)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>End Date</span>
                            <strong>
                                {getDate(subscription.endDate)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Plan Price</span>
                            <strong>
                                {subscription.price !== undefined
                                    ? `₹${Number(subscription.price).toLocaleString("en-IN")}`
                                    : "Not available"}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="sa-details-card">
                    <div className="sa-details-card-heading">
                        <CalendarDays size={18} />
                        <h3>Account Activity</h3>
                    </div>

                    <div className="sa-details-info-list">
                        <div className="sa-details-info-item">
                            <span>Registration Date</span>
                            <strong>
                                {getDate(restaurant.createdAt)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Last Updated</span>
                            <strong>
                                {getDate(restaurant.updatedAt)}
                            </strong>
                        </div>

                        <div className="sa-details-info-item">
                            <span>Restaurant ID</span>
                            <strong>{getValue(restaurant._id)}</strong>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default RestaurantDetails;
