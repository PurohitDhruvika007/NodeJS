
import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FaStore,
    FaUsers,
    FaClock,
    FaRupeeSign,
    FaExclamationCircle,
    FaSyncAlt,
    FaArrowUp,
    FaArrowRight,
    FaCalendarAlt,
    FaCreditCard
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

import { fetchSuperAdminDashboard } from "../../redux/slices/superAdminDashboardSlice";
import Loader from "../../components/common/Loader";

import "./SuperAdminDashboard.css";

const formatCurrency = (amount) => {
    const value = Number(amount || 0);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(value);
};

const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getArray = (...values) => {
    return values.find((value) => Array.isArray(value)) || [];
};

const getValue = (object, keys, fallback = 0) => {
    for (const key of keys) {
        const value = object?.[key];

        if (value !== undefined && value !== null) {
            return value;
        }
    }

    return fallback;
};

function SuperAdminDashboard() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        dashboard,
        isLoading,
        error
    } = useSelector((state) => state.superAdminDashboard);

    const loadDashboard = useCallback(() => {
        dispatch(fetchSuperAdminDashboard());
    }, [dispatch]);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const data = useMemo(
        () => dashboard?.data || dashboard?.dashboard || dashboard || {},
        [dashboard]
    );

    const stats = data.stats || data.summary || data.overview || data;

    const totalRestaurants = Number(
        getValue(stats, [
            "totalRestaurants",
            "restaurantCount",
            "totalRestaurant"
        ])
    );

    const activeSubscriptions = Number(
        getValue(stats, [
            "activeSubscriptions",
            "activeSubscriptionCount",
            "totalActiveSubscriptions"
        ])
    );

    const trialSubscriptions = Number(
        getValue(stats, [
            "trialSubscriptions",
            "trialSubscriptionCount",
            "totalTrials",
            "totalTrialSubscriptions"
        ])
    );

    const totalRevenue = Number(
        getValue(stats, [
            "totalRevenue",
            "revenue",
            "totalPayments",
            "totalAmount"
        ])
    );

    const expiredSubscriptions = Number(
        getValue(stats, [
            "expiredSubscriptions",
            "expiredSubscriptionCount",
            "totalExpiredSubscriptions"
        ])
    );

    const recentRestaurants = useMemo(
        () => getArray(
            data.recentRestaurants,
            data.latestRestaurants,
            data.restaurants?.recent,
            data.restaurants
        ).slice(0, 5),
        [data]
    );

    const recentSubscriptions = useMemo(
        () => getArray(
            data.recentSubscriptions,
            data.latestSubscriptions,
            data.subscriptions?.recent,
            data.subscriptions
        ).slice(0, 5),
        [data]
    );

    const restaurantStatus = [
        {
            label: "Active Subscriptions",
            value: activeSubscriptions,
            className: "active"
        },
        {
            label: "Trial Subscriptions",
            value: trialSubscriptions,
            className: "trial"
        },
        {
            label: "Expired Subscriptions",
            value: expiredSubscriptions,
            className: "expired"
        }
    ];

    const statCards = [
        {
            title: "Total Restaurants",
            value: totalRestaurants.toLocaleString("en-IN"),
            icon: <FaStore />,
            className: "restaurants",
            description: "Registered restaurants",
            path: "/super-admin/restaurants"
        },
        {
            title: "Active Subscriptions",
            value: activeSubscriptions.toLocaleString("en-IN"),
            icon: <FaUsers />,
            className: "subscriptions",
            description: "Currently active plans",
            path: "/super-admin/subscriptions"
        },
        {
            title: "Trial Subscriptions",
            value: trialSubscriptions.toLocaleString("en-IN"),
            icon: <FaClock />,
            className: "trials",
            description: "Restaurants on trial",
            path: "/super-admin/subscriptions"
        },
        {
            title: "Total Revenue",
            value: formatCurrency(totalRevenue),
            icon: <FaRupeeSign />,
            className: "revenue",
            description: "Total recorded payments",
            path: "/super-admin/payments"
        },
        {
            title: "Expired Subscriptions",
            value: expiredSubscriptions.toLocaleString("en-IN"),
            icon: <FaExclamationCircle />,
            className: "expired",
            description: "Subscriptions that expired",
            path: "/super-admin/subscriptions"
        }
    ];

    const getRestaurantName = (restaurant) => {
        return (
            restaurant?.restaurantName ||
            restaurant?.name ||
            restaurant?.businessName ||
            restaurant?.restaurant?.name ||
            "Unnamed Restaurant"
        );
    };

    const getRestaurantEmail = (restaurant) => {
        return (
            restaurant?.email ||
            restaurant?.ownerEmail ||
            restaurant?.owner?.email ||
            "No email available"
        );
    };

    const getSubscriptionName = (subscription) => {
        return (
            subscription?.restaurant?.name ||
            subscription?.restaurantName ||
            subscription?.restaurant?.restaurantName ||
            subscription?.name ||
            "Restaurant subscription"
        );
    };

    const getStatusClass = (status) => {
        const normalizedStatus = String(status || "unknown")
            .toLowerCase()
            .replace(/\s+/g, "-");

        return normalizedStatus;
    };

    if (isLoading && !dashboard) {
        return <Loader />;
    }

    return (
        <div className="super-dashboard">
            <div className="super-dashboard-header">
                <div>
                    <span className="super-dashboard-eyebrow">
                        SUPER ADMIN PANEL
                    </span>

                    <h1>Dashboard Overview</h1>

                    <p>
                        Monitor restaurants, subscriptions and platform
                        performance from one place.
                    </p>
                </div>

                <button
                    type="button"
                    className="super-dashboard-refresh"
                    onClick={loadDashboard}
                    disabled={isLoading}
                >
                    <FaSyncAlt className={isLoading ? "spinning" : ""} />
                    {isLoading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="super-dashboard-error">
                    <FaExclamationCircle />
                    <span>
                        {typeof error === "string"
                            ? error
                            : error?.message || "Unable to load dashboard data."}
                    </span>
                </div>
            )}

            <div className="super-dashboard-stats">
                {statCards.map((card) => (
                    <button
                        type="button"
                        className={`super-dashboard-stat-card ${card.className}`}
                        key={card.title}
                        onClick={() => navigate(card.path)}
                    >
                        <div className="super-dashboard-stat-top">
                            <span className="super-dashboard-stat-icon">
                                {card.icon}
                            </span>

                            <FaArrowUp className="super-dashboard-stat-arrow" />
                        </div>

                        <div className="super-dashboard-stat-value">
                            {card.value}
                        </div>

                        <h3>{card.title}</h3>
                        <p>{card.description}</p>
                    </button>
                ))}
            </div>

            <div className="super-dashboard-content-grid">
                <section className="super-dashboard-panel">
                    <div className="super-dashboard-panel-header">
                        <div>
                            <h2>Subscription Overview</h2>
                            <p>Current subscription distribution</p>
                        </div>

                        <span className="super-dashboard-panel-icon">
                            <FaCreditCard />
                        </span>
                    </div>

                    <div className="super-dashboard-status-list">
                        {restaurantStatus.map((item) => (
                            <div
                                className="super-dashboard-status-item"
                                key={item.label}
                            >
                                <div className="super-dashboard-status-info">
                                    <span
                                        className={`super-dashboard-status-dot ${item.className}`}
                                    />
                                    <span>{item.label}</span>
                                </div>

                                <strong>
                                    {item.value.toLocaleString("en-IN")}
                                </strong>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        className="super-dashboard-text-link"
                        onClick={() => navigate("/super-admin/subscriptions")}
                    >
                        View all subscriptions <FaArrowRight />
                    </button>
                </section>

                <section className="super-dashboard-panel">
                    <div className="super-dashboard-panel-header">
                        <div>
                            <h2>Quick Actions</h2>
                            <p>Navigate to important sections</p>
                        </div>

                        <span className="super-dashboard-panel-icon">
                            <FaArrowRight />
                        </span>
                    </div>

                    <div className="super-dashboard-quick-actions">
                        <button
                            type="button"
                            onClick={() => navigate("/super-admin/restaurants")}
                        >
                            <span className="quick-action-icon">
                                <FaStore />
                            </span>
                            <span>
                                <strong>Manage Restaurants</strong>
                                <small>View and manage registered restaurants</small>
                            </span>
                            <FaArrowRight className="quick-action-arrow" />
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/super-admin/subscriptions")}
                        >
                            <span className="quick-action-icon">
                                <FaUsers />
                            </span>
                            <span>
                                <strong>Manage Subscriptions</strong>
                                <small>Track plans and subscription status</small>
                            </span>
                            <FaArrowRight className="quick-action-arrow" />
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/super-admin/payments")}
                        >
                            <span className="quick-action-icon">
                                <FaRupeeSign />
                            </span>
                            <span>
                                <strong>View Payments</strong>
                                <small>Review recorded payment transactions</small>
                            </span>
                            <FaArrowRight className="quick-action-arrow" />
                        </button>
                    </div>
                </section>
            </div>

            <section className="super-dashboard-panel super-dashboard-table-panel">
                <div className="super-dashboard-panel-header">
                    <div>
                        <h2>Recent Restaurants</h2>
                        <p>Latest restaurants registered on the platform</p>
                    </div>

                    <button
                        type="button"
                        className="super-dashboard-view-all"
                        onClick={() => navigate("/super-admin/restaurants")}
                    >
                        View All <FaArrowRight />
                    </button>
                </div>

                {recentRestaurants.length > 0 ? (
                    <div className="super-dashboard-table-wrapper">
                        <table className="super-dashboard-table">
                            <thead>
                                <tr>
                                    <th>Restaurant</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Registered On</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentRestaurants.map((restaurant, index) => (
                                    <tr key={restaurant._id || restaurant.id || index}>
                                        <td>
                                            <div className="super-dashboard-restaurant-cell">
                                                <span className="restaurant-avatar">
                                                    {getRestaurantName(restaurant)
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </span>

                                                <strong>
                                                    {getRestaurantName(restaurant)}
                                                </strong>
                                            </div>
                                        </td>

                                        <td>{getRestaurantEmail(restaurant)}</td>

                                        <td>
                                            <span
                                                className={`super-dashboard-badge ${getStatusClass(
                                                    restaurant.status ||
                                                    (restaurant.isActive ? "active" : "inactive")
                                                )}`}
                                            >
                                                {restaurant.status ||
                                                    (restaurant.isActive ? "Active" : "Inactive")}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="super-dashboard-date">
                                                <FaCalendarAlt />
                                                {formatDate(restaurant.createdAt)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="super-dashboard-empty">
                        No restaurant records available.
                    </div>
                )}
            </section>

            <section className="super-dashboard-panel super-dashboard-table-panel">
                <div className="super-dashboard-panel-header">
                    <div>
                        <h2>Recent Subscriptions</h2>
                        <p>Latest subscription activity</p>
                    </div>

                    <button
                        type="button"
                        className="super-dashboard-view-all"
                        onClick={() => navigate("/super-admin/subscriptions")}
                    >
                        View All <FaArrowRight />
                    </button>
                </div>

                {recentSubscriptions.length > 0 ? (
                    <div className="super-dashboard-table-wrapper">
                        <table className="super-dashboard-table">
                            <thead>
                                <tr>
                                    <th>Restaurant</th>
                                    <th>Plan</th>
                                    <th>Status</th>
                                    <th>Start Date</th>
                                    <th>End Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentSubscriptions.map((subscription, index) => (
                                    <tr key={subscription._id || subscription.id || index}>
                                        <td>
                                            <strong>
                                                {getSubscriptionName(subscription)}
                                            </strong>
                                        </td>

                                        <td>
                                            {subscription.plan?.name ||
                                                subscription.planName ||
                                                "—"}
                                        </td>

                                        <td>
                                            <span
                                                className={`super-dashboard-badge ${getStatusClass(
                                                    subscription.status
                                                )}`}
                                            >
                                                {subscription.status || "Unknown"}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(
                                                subscription.startDate ||
                                                subscription.startedAt
                                            )}
                                        </td>

                                        <td>
                                            {formatDate(
                                                subscription.endDate ||
                                                subscription.expiryDate
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="super-dashboard-empty">
                        No subscription records available.
                    </div>
                )}
            </section>
        </div>
    );
}

export default SuperAdminDashboard;
