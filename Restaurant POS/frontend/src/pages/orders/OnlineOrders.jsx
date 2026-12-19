
import { useCallback, useEffect, useState } from "react";
import {
    FaSyncAlt,
    FaCheck,
    FaTimes,
    FaMapMarkerAlt,
    FaPhone,
    FaClock
} from "react-icons/fa";

import api from "../../services/api";

import "./OnlineOrders.css";

function getOrdersFromResponse(response) {
    const data = response?.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.orders)) return data.orders;
    if (Array.isArray(data?.data)) return data.data;

    return [];
}

function formatDate(date) {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function OnlineOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchOnlineOrders = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            setError("");

            const response = await api.get("/orders/online");

            setOrders(getOrdersFromResponse(response));
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load online orders."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadOrders = async () => {
            try {
                const response = await api.get("/orders/online");

                if (!cancelled) {
                    setOrders(getOrdersFromResponse(response));
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load online orders."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadOrders();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleOrderAction = async (orderId, action) => {
        try {
            setActionLoading(`${orderId}-${action}`);
            setError("");
            setSuccess("");

            await api.patch(`/orders/online/${orderId}/${action}`);

            setSuccess(
                action === "accept"
                    ? "Online order accepted successfully."
                    : "Online order rejected successfully."
            );

            await fetchOnlineOrders(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                `Unable to ${action} this order.`
            );
        } finally {
            setActionLoading("");
        }
    };

    return (
        <div className="online-orders-page">
            <div className="online-orders-header">
                <div>
                    <span className="online-orders-eyebrow">
                        ORDER MANAGEMENT
                    </span>

                    <h2>Online Orders</h2>

                    <p>
                        Manage incoming online delivery orders.
                    </p>
                </div>

                <button
                    type="button"
                    className="online-orders-refresh"
                    onClick={() => fetchOnlineOrders()}
                    disabled={loading}
                >
                    <FaSyncAlt />
                    Refresh
                </button>
            </div>

            {success && (
                <div className="online-orders-success">
                    {success}
                </div>
            )}

            {error && (
                <div className="online-orders-error">
                    {error}
                </div>
            )}

            <div className="online-orders-summary">
                <div>
                    <span>Total New Orders</span>
                    <strong>{orders.length}</strong>
                </div>
            </div>

            {loading ? (
                <div className="online-orders-state">
                    Loading online orders...
                </div>
            ) : orders.length === 0 ? (
                <div className="online-orders-state">
                    <h3>No New Online Orders</h3>
                    <p>
                        New online orders will appear here.
                    </p>
                </div>
            ) : (
                <div className="online-orders-grid">
                    {orders.map((order) => {
                        const orderId = order._id;
                        const items = Array.isArray(order.items)
                            ? order.items
                            : [];

                        const isNew =
                            (order.onlineOrderStatus || "New").toLowerCase() === "new";

                        return (
                            <div
                                className="online-order-card"
                                key={orderId}
                            >
                                <div className="online-order-card-header">
                                    <div>
                                        <span className="online-order-label">
                                            ORDER
                                        </span>

                                        <h3>
                                            {order.orderId || orderId}
                                        </h3>
                                    </div>

                                    <span className="online-order-status">
                                        {order.onlineOrderStatus || "New"}
                                    </span>
                                </div>

                                <div className="online-order-info">
                                    <p>
                                        <strong>
                                            {order.customerName || "Customer"}
                                        </strong>
                                    </p>

                                    <p>
                                        <FaPhone />
                                        {order.customerPhone || "N/A"}
                                    </p>

                                    <p>
                                        <FaMapMarkerAlt />
                                        {order.deliveryAddress || "No address provided"}
                                    </p>

                                    <p>
                                        <FaClock />
                                        {formatDate(order.createdAt)}
                                    </p>
                                </div>

                                {order.deliveryInstructions && (
                                    <div className="online-order-instructions">
                                        <strong>Delivery Instructions</strong>
                                        <p>{order.deliveryInstructions}</p>
                                    </div>
                                )}

                                <div className="online-order-items">
                                    <h4>Order Items</h4>

                                    {items.length === 0 ? (
                                        <p>No items found.</p>
                                    ) : (
                                        items.map((item, index) => (
                                            <div
                                                className="online-order-item"
                                                key={item._id || index}
                                            >
                                                <span>
                                                    {item.name || item.dish?.name || "Dish"}
                                                    {" "}× {item.quantity}
                                                </span>

                                                <strong>
                                                    ₹{(
                                                        Number(item.price || 0) *
                                                        Number(item.quantity || 0)
                                                    ).toFixed(2)}
                                                </strong>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="online-order-total">
                                    <span>Grand Total</span>
                                    <strong>
                                        ₹{Number(
                                            order.grandTotal ??
                                            order.totalAmount ??
                                            order.total ??
                                            0
                                        ).toFixed(2)}
                                    </strong>
                                </div>

                                <div className="online-order-payment">
                                    Payment Method:{" "}
                                    <strong>
                                        {order.paymentMethod || "Not Selected"}
                                    </strong>
                                </div>

                                {isNew && (
                                    <div className="online-order-actions">
                                        <button
                                            type="button"
                                            className="online-order-reject"
                                            disabled={Boolean(actionLoading)}
                                            onClick={() =>
                                                handleOrderAction(orderId, "reject")
                                            }
                                        >
                                            <FaTimes />
                                            {actionLoading === `${orderId}-reject`
                                                ? "Rejecting..."
                                                : "Reject"}
                                        </button>

                                        <button
                                            type="button"
                                            className="online-order-accept"
                                            disabled={Boolean(actionLoading)}
                                            onClick={() =>
                                                handleOrderAction(orderId, "accept")
                                            }
                                        >
                                            <FaCheck />
                                            {actionLoading === `${orderId}-accept`
                                                ? "Accepting..."
                                                : "Accept Order"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default OnlineOrders;
