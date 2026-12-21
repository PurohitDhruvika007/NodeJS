
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
    Search,
    RefreshCw,
    Eye,
    XCircle
} from "lucide-react";

import {
    fetchSubscriptions,
    cancelSubscription,
    clearSubscriptionError,
    clearSubscriptionMessage
} from "../../redux/slices/subscriptionSlice";

import "./Subscriptions.css";

const Subscriptions = () => {
    const dispatch = useDispatch();

    const {
        subscriptions,
        isLoading,
        error,
        message
    } = useSelector((state) => state.subscriptions);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");

    useEffect(() => {
        dispatch(fetchSubscriptions());
    }, [dispatch]);

    const subscriptionList = useMemo(() => {
        const list = Array.isArray(subscriptions)
            ? subscriptions
            : [];

        return list.filter((subscription) => {
            const restaurantName =
                subscription.restaurant?.restaurantName ||
                subscription.restaurant?.name ||
                subscription.restaurantName ||
                "";

            const planName =
                subscription.plan?.name ||
                subscription.planName ||
                "";

            const searchValue =
                `${restaurantName} ${planName} ${subscription.status || ""}`
                    .toLowerCase();

            const matchesSearch = searchValue.includes(
                search.toLowerCase()
            );

            const matchesStatus =
                status === "All" ||
                String(subscription.status || "").toLowerCase() ===
                status.toLowerCase();

            return matchesSearch && matchesStatus;
        });
    }, [subscriptions, search, status]);

    const handleRefresh = () => {
        dispatch(clearSubscriptionError());
        dispatch(clearSubscriptionMessage());
        dispatch(fetchSubscriptions());
    };

    const handleCancel = async (subscription) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this subscription?"
        );

        if (!confirmed) return;

        const result = await dispatch(
            cancelSubscription(subscription._id)
        );

        if (result.meta.requestStatus === "fulfilled") {
            dispatch(fetchSubscriptions());
        }
    };

    const getDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusClass = (value) => {
        const normalized = String(value || "").toLowerCase();

        if (normalized === "active") return "active";
        if (normalized === "cancelled" || normalized === "canceled") {
            return "cancelled";
        }
        if (normalized === "expired") return "expired";

        return "pending";
    };

    return (
        <div className="sa-subscriptions-page">
            <div className="sa-subscriptions-heading">
                <div>
                    <h1>Subscriptions</h1>
                    <p>Monitor restaurant subscription records.</p>
                </div>

                <button
                    className="sa-subscriptions-refresh"
                    onClick={handleRefresh}
                    disabled={isLoading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="sa-subscriptions-toolbar">
                <div className="sa-subscriptions-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search restaurant or plan..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="sa-subscriptions-filter"
                >
                    <option value="All">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Expired">Expired</option>
                </select>
            </div>

            {error && (
                <div className="sa-subscriptions-alert error">
                    {typeof error === "string"
                        ? error
                        : error.message || "Something went wrong."}
                </div>
            )}

            {message && (
                <div className="sa-subscriptions-alert success">
                    {message}
                </div>
            )}

            <div className="sa-subscriptions-table-card">
                <div className="sa-subscriptions-table-heading">
                    <h3>Subscription Records</h3>
                    <span>{subscriptionList.length} records</span>
                </div>

                {isLoading ? (
                    <div className="sa-subscriptions-empty">
                        Loading subscriptions...
                    </div>
                ) : subscriptionList.length === 0 ? (
                    <div className="sa-subscriptions-empty">
                        <h3>No subscriptions found</h3>
                        <p>There are no matching subscription records.</p>
                    </div>
                ) : (
                    <div className="sa-subscriptions-table-wrapper">
                        <table className="sa-subscriptions-table">
                            <thead>
                                <tr>
                                    <th>Restaurant</th>
                                    <th>Plan</th>
                                    <th>Price</th>
                                    <th>Start Date</th>
                                    <th>End Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {subscriptionList.map((subscription) => {
                                    const restaurant =
                                        subscription.restaurant || {};

                                    const restaurantName =
                                        restaurant.restaurantName ||
                                        restaurant.name ||
                                        subscription.restaurantName ||
                                        "Unknown Restaurant";

                                    const planName =
                                        subscription.plan?.name ||
                                        subscription.planName ||
                                        "Unknown Plan";

                                    const currentStatus =
                                        subscription.status || "Pending";

                                    return (
                                        <tr key={subscription._id}>
                                            <td>
                                                <strong className="sa-subscription-restaurant">
                                                    {restaurantName}
                                                </strong>
                                            </td>

                                            <td>{planName}</td>

                                            <td className="sa-subscription-price">
                                                ₹
                                                {Number(
                                                    subscription.price ??
                                                    subscription.amount ??
                                                    0
                                                ).toLocaleString("en-IN")}
                                            </td>

                                            <td>
                                                {getDate(
                                                    subscription.startDate
                                                )}
                                            </td>

                                            <td>
                                                {getDate(
                                                    subscription.endDate
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`sa-subscription-status ${getStatusClass(
                                                        currentStatus
                                                    )}`}
                                                >
                                                    {currentStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="sa-subscription-actions">
                                                    <Link
                                                        to={`/super-admin/subscriptions/${subscription._id}`}
                                                        title="View subscription"
                                                        className="view"
                                                    >
                                                        <Eye size={17} />
                                                    </Link>

                                                    {String(
                                                        currentStatus
                                                    ).toLowerCase() === "active" && (
                                                            <button
                                                                className="cancel"
                                                                title="Cancel subscription"
                                                                onClick={() =>
                                                                    handleCancel(
                                                                        subscription
                                                                    )
                                                                }
                                                            >
                                                                <XCircle size={17} />
                                                            </button>
                                                        )}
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

export default Subscriptions;
