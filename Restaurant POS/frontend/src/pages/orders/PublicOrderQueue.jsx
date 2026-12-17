
import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import "./PublicOrderQueue.css";

const PublicOrderQueue = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [acceptingId, setAcceptingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchPublicOrders = useCallback(async (showLoader = false) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            const response = await api.get("/orders/public-queue");

            setOrders(response.data.orders || []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load public orders."
            );
        } finally {
            if (showLoader) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const initialFetch = setTimeout(() => {
            fetchPublicOrders(true);
        }, 0);

        const interval = setInterval(() => {
            fetchPublicOrders();
        }, 5000);

        return () => {
            clearTimeout(initialFetch);
            clearInterval(interval);
        };
    }, [fetchPublicOrders]);

    const handleAcceptOrder = async (orderId) => {
        try {
            setAcceptingId(orderId);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/orders/public/${orderId}/accept`
            );

            setOrders((previousOrders) =>
                previousOrders.filter(
                    (order) => order._id !== orderId
                )
            );

            setSuccess(
                response.data.message ||
                "Order accepted successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to accept this order."
            );

            fetchPublicOrders();
        } finally {
            setAcceptingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatPrice = (amount) => {
        return `₹${Number(amount || 0).toFixed(2)}`;
    };

    return (
        <div className="public-order-queue">
            <div className="public-order-header">
                <div>
                    <h2>Public Order Queue</h2>
                    <p>
                        Review and accept customer orders placed online.
                    </p>
                </div>

                <div className="public-order-count">
                    <span>{orders.length}</span>
                    <small>Pending Orders</small>
                </div>
            </div>

            {error && (
                <div className="public-order-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="public-order-alert success">
                    {success}
                </div>
            )}

            {loading ? (
                <div className="public-order-empty">
                    Loading public orders...
                </div>
            ) : orders.length === 0 ? (
                <div className="public-order-empty">
                    <h4>No Pending Public Orders</h4>
                    <p>
                        New customer orders will appear here automatically.
                    </p>
                </div>
            ) : (
                <div className="public-order-list">
                    {orders.map((order) => (
                        <div
                            className="public-order-card"
                            key={order._id}
                        >
                            <div className="public-order-card-header">
                                <div>
                                    <h4>{order.orderId}</h4>
                                    <span className="public-order-date">
                                        {formatDate(order.createdAt)}
                                    </span>
                                </div>

                                <span className="public-order-status">
                                    Pending Acceptance
                                </span>
                            </div>

                            <div className="public-order-customer">
                                <div>
                                    <label>Customer</label>
                                    <strong>{order.customerName}</strong>
                                </div>

                                <div>
                                    <label>Phone</label>
                                    <strong>{order.customerPhone}</strong>
                                </div>

                                <div>
                                    <label>Order Type</label>
                                    <strong>
                                        {order.orderType || "Dine-in"}
                                    </strong>
                                </div>

                                {order.orderType === "Dine-in" && (
                                    <>
                                        <div>
                                            <label>Table</label>
                                            <strong>
                                                {order.table?.name ||
                                                    order.table?.tableNumber ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <label>Customer Count</label>
                                            <strong>
                                                {order.customerCount}
                                            </strong>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="public-order-items">
                                <h5>Order Items</h5>

                                {order.items?.map((item, index) => (
                                    <div
                                        className="public-order-item"
                                        key={item._id || index}
                                    >
                                        <span>
                                            {item.name ||
                                                item.dish?.name ||
                                                "Dish"}
                                        </span>

                                        <span>× {item.quantity}</span>

                                        <strong>
                                            {formatPrice(item.subtotal)}
                                        </strong>
                                    </div>
                                ))}
                            </div>

                            <div className="public-order-total">
                                <div>
                                    <span>Subtotal</span>
                                    <strong>
                                        {formatPrice(order.subtotal)}
                                    </strong>
                                </div>

                                <div>
                                    <span>GST</span>
                                    <strong>
                                        {formatPrice(order.gstAmount)}
                                    </strong>
                                </div>

                                <div className="grand-total">
                                    <span>Total Amount</span>
                                    <strong>
                                        {formatPrice(order.totalAmount)}
                                    </strong>
                                </div>
                            </div>

                            <div className="public-order-actions">
                                <button
                                    type="button"
                                    className="accept-public-order-btn"
                                    disabled={acceptingId === order._id}
                                    onClick={() =>
                                        handleAcceptOrder(order._id)
                                    }
                                >
                                    {acceptingId === order._id
                                        ? "Accepting..."
                                        : "Accept Order"}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PublicOrderQueue;
