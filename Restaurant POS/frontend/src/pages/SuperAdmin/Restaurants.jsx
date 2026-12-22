
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
    Search,
    RefreshCw,
    Eye,
    Trash2,
    Ban,
    CheckCircle
} from "lucide-react";

import {
    fetchRestaurants,
    activateRestaurant,
    suspendRestaurant,
    deleteRestaurant,
    clearRestaurantError,
    clearRestaurantMessage
} from "../../redux/slices/restaurantSlice";

import "./Restaurants.css";

const Restaurants = () => {
    const dispatch = useDispatch();

    const { restaurants, isLoading, error, message } = useSelector(
        (state) => state.restaurants
    );

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");

    useEffect(() => {
        dispatch(fetchRestaurants());
    }, [dispatch]);

    const getRestaurantName = (restaurant) =>
        restaurant.restaurantName ||
        restaurant.name ||
        "Unnamed Restaurant";

    const getStatus = (restaurant) => {
        const currentStatus = String(restaurant.status || "").toLowerCase();

        if (["pending", "active", "suspended"].includes(currentStatus)) {
            return currentStatus;
        }

        return restaurant.isActive ? "active" : "suspended";
    };

    const restaurantList = useMemo(() => {
        const list = Array.isArray(restaurants) ? restaurants : [];

        return list.filter((restaurant) => {
            const searchText = search.toLowerCase();

            const matchesSearch = [
                restaurant.restaurantName,
                restaurant.name,
                restaurant.ownerName,
                restaurant.email,
                restaurant.phone
            ].some((value) =>
                String(value || "").toLowerCase().includes(searchText)
            );

            const currentStatus = getStatus(restaurant);

            const matchesStatus =
                status === "All" || currentStatus === status.toLowerCase();

            return matchesSearch && matchesStatus;
        });
    }, [restaurants, search, status]);

    const handleRefresh = () => {
        dispatch(clearRestaurantError());
        dispatch(clearRestaurantMessage());
        dispatch(fetchRestaurants());
    };

    const handleStatusChange = async (restaurant) => {
        const currentStatus = getStatus(restaurant);

        const action =
            currentStatus === "active"
                ? suspendRestaurant(restaurant._id)
                : activateRestaurant(restaurant._id);

        const result = await dispatch(action);

        if (result.meta.requestStatus === "fulfilled") {
            dispatch(fetchRestaurants());
        }
    };

    const handleDelete = async (restaurant) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${getRestaurantName(restaurant)}?`
        );

        if (!confirmed) return;

        const result = await dispatch(deleteRestaurant(restaurant._id));

        if (result.meta.requestStatus === "fulfilled") {
            dispatch(fetchRestaurants());
        }
    };

    return (
        <div className="sa-restaurants-page">
            <div className="sa-restaurants-heading">
                <div>
                    <h1>Restaurants</h1>
                    <p>Manage all registered restaurants on the platform.</p>
                </div>

                <button
                    className="sa-restaurant-refresh"
                    onClick={handleRefresh}
                    disabled={isLoading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="sa-restaurant-toolbar">
                <div className="sa-restaurant-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search restaurant, owner, email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    className="sa-restaurant-filter"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="All">All Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                </select>
            </div>

            {error && (
                <div className="sa-restaurant-alert error">
                    {typeof error === "string"
                        ? error
                        : error.message || "Something went wrong."}
                </div>
            )}

            {message && (
                <div className="sa-restaurant-alert success">
                    {message}
                </div>
            )}

            <div className="sa-restaurant-table-card">
                <div className="sa-restaurant-table-heading">
                    <h3>Restaurant List</h3>
                    <span>{restaurantList.length} restaurants</span>
                </div>

                {isLoading ? (
                    <div className="sa-restaurant-loading">
                        Loading restaurants...
                    </div>
                ) : restaurantList.length === 0 ? (
                    <div className="sa-restaurant-empty">
                        <h3>No restaurants found</h3>
                        <p>Try changing your search or status filter.</p>
                    </div>
                ) : (
                    <div className="sa-restaurant-table-wrapper">
                        <table className="sa-restaurant-table">
                            <thead>
                                <tr>
                                    <th>Restaurant</th>
                                    <th>Owner</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {restaurantList.map((restaurant) => {
                                    const currentStatus = getStatus(restaurant);
                                    const isActive = currentStatus === "active";

                                    return (
                                        <tr key={restaurant._id}>
                                            <td>
                                                <div className="sa-restaurant-name">
                                                    {getRestaurantName(restaurant)}
                                                </div>
                                            </td>

                                            <td>
                                                {restaurant.ownerName ||
                                                    restaurant.owner?.name ||
                                                    "—"}
                                            </td>

                                            <td>{restaurant.email || "—"}</td>

                                            <td>{restaurant.phone || "—"}</td>

                                            <td>
                                                <span
                                                    className={`sa-restaurant-status ${currentStatus}`}
                                                >
                                                    {currentStatus.charAt(0).toUpperCase() +
                                                        currentStatus.slice(1)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="sa-restaurant-actions">
                                                    <Link
                                                        to={`/super-admin/restaurants/${restaurant._id}`}
                                                        title="View details"
                                                        aria-label="View restaurant details"
                                                        className="view"
                                                    >
                                                        <Eye size={17} />
                                                    </Link>

                                                    <button
                                                        type="button"
                                                        title={
                                                            isActive
                                                                ? "Suspend restaurant"
                                                                : "Activate restaurant"
                                                        }
                                                        aria-label={
                                                            isActive
                                                                ? "Suspend restaurant"
                                                                : "Activate restaurant"
                                                        }
                                                        className={
                                                            isActive
                                                                ? "suspend"
                                                                : "activate"
                                                        }
                                                        onClick={() =>
                                                            handleStatusChange(restaurant)
                                                        }
                                                    >
                                                        {isActive ? (
                                                            <Ban size={17} />
                                                        ) : (
                                                            <CheckCircle size={17} />
                                                        )}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Delete restaurant"
                                                        aria-label="Delete restaurant"
                                                        className="delete"
                                                        onClick={() =>
                                                            handleDelete(restaurant)
                                                        }
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Restaurants;
