
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FaUtensils,
    FaSyncAlt,
    FaClock,
    FaCheckCircle
} from "react-icons/fa";

import {
    fetchOrders,
    updateKitchenItemStatus
} from "../../redux/slices/orderSlice";

import Loader from "../../components/common/Loader";

import "./Orders.css";

const ACTIVE_ORDER_STATUSES = ["Pending", "Preparing", "Ready"];
const ACTIVE_ITEM_STATUSES = ["Pending", "Preparing"];

function KitchenOrders() {
    const dispatch = useDispatch();

    const {
        orders = [],
        isLoading,
        isUpdating,
        isError,
        message
    } = useSelector((state) => state.orders);

    const [processingItemId, setProcessingItemId] = useState("");

    const loadOrders = useCallback(() => {
        return dispatch(fetchOrders({ activeOnly: "false" }));
    }, [dispatch]);

    useEffect(() => {
        loadOrders();

        const refreshInterval = setInterval(() => {
            loadOrders();
        }, 5000);

        return () => clearInterval(refreshInterval);
    }, [loadOrders]);

    const sortedOrders = useMemo(() => {
        return [...orders]
            .filter((order) =>
                ACTIVE_ORDER_STATUSES.includes(order.status)
            )
            .sort(
                (a, b) =>
                    new Date(a.createdAt) - new Date(b.createdAt)
            );
    }, [orders]);

    const tokenNumbers = useMemo(() => {
        return new Map(
            sortedOrders.map((order, index) => [
                order._id,
                index + 1
            ])
        );
    }, [sortedOrders]);

    const kitchenOrders = useMemo(() => {
        return sortedOrders
            .map((order) => ({
                ...order,
                activeKitchenItems: (order.kitchenItems || []).filter(
                    (item) =>
                        ACTIVE_ITEM_STATUSES.includes(item.status) &&
                        Number(item.quantity) > 0
                )
            }))
            .filter((order) => order.activeKitchenItems.length > 0);
    }, [sortedOrders]);

    const pendingCount = kitchenOrders.reduce(
        (total, order) =>
            total +
            order.activeKitchenItems.filter(
                (item) => item.status === "Pending"
            ).length,
        0
    );

    const preparingCount = kitchenOrders.reduce(
        (total, order) =>
            total +
            order.activeKitchenItems.filter(
                (item) => item.status === "Preparing"
            ).length,
        0
    );

    const activeItemsCount = pendingCount + preparingCount;

    const handleRefresh = () => {
        loadOrders();
    };

    const handleStatusChange = async (orderId, item, status) => {
        const allowedStatuses = {
            Pending: "Preparing",
            Preparing: "Ready"
        };

        if (allowedStatuses[item.status] !== status) {
            return;
        }

        const itemKey = `${orderId}-${item._id}`;
        setProcessingItemId(itemKey);

        try {
            await dispatch(
                updateKitchenItemStatus({
                    orderId,
                    itemId: item._id,
                    status
                })
            ).unwrap();

            await loadOrders().unwrap();
        } catch (error) {
            console.error("Kitchen item update failed:", error);
        } finally {
            setProcessingItemId("");
        }
    };

    if (isLoading && orders.length === 0) {
        return <Loader />;
    }

    return (
        <div className="orders-page">
            <div className="orders-header">
                <div>
                    <h1>Kitchen Orders</h1>
                    <p>
                        Manage incoming food items and their preparation status.
                    </p>
                </div>

                <div className="orders-header-actions">
                    <button
                        type="button"
                        className="orders-refresh-btn"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        <FaSyncAlt />
                        Refresh
                    </button>
                </div>
            </div>

            {isError && (
                <div className="orders-error">
                    {message || "Unable to load kitchen orders."}
                </div>
            )}

            <div className="orders-stats">
                <div className="orders-stat-card">
                    <div className="orders-stat-icon pending">
                        <FaClock />
                    </div>
                    <div>
                        <span>Pending Items</span>
                        <h3>{pendingCount}</h3>
                    </div>
                </div>

                <div className="orders-stat-card">
                    <div className="orders-stat-icon preparing">
                        <FaUtensils />
                    </div>
                    <div>
                        <span>Preparing Items</span>
                        <h3>{preparingCount}</h3>
                    </div>
                </div>

                <div className="orders-stat-card">
                    <div className="orders-stat-icon completed">
                        <FaCheckCircle />
                    </div>
                    <div>
                        <span>Active Kitchen Items</span>
                        <h3>{activeItemsCount}</h3>
                    </div>
                </div>
            </div>

            <div className="orders-content">
                <div className="orders-toolbar">
                    <h3>Active Orders</h3>
                    <span>Auto refreshes every 5 seconds</span>
                </div>

                {kitchenOrders.length === 0 ? (
                    <div className="orders-empty">
                        <FaUtensils />
                        <h3>No Active Orders</h3>
                        <p>New food items will appear here automatically.</p>
                    </div>
                ) : (
                    <div className="orders-cards-grid">
                        {kitchenOrders.map((order) => (
                            <article
                                className="order-card"
                                key={order._id}
                            >
                                <div className="order-card-header">
                                    <div>
                                        <span className="order-card-label">
                                            Kitchen Token
                                        </span>
                                        <h3>
                                            #{tokenNumbers.get(order._id)}
                                        </h3>
                                    </div>

                                    <span
                                        className={`kitchen-status ${String(
                                            order.status || "Pending"
                                        ).toLowerCase()}`}
                                    >
                                        {order.status || "Pending"}
                                    </span>
                                </div>

                                <div className="order-card-info">
                                    <div>
                                        <span>Table</span>
                                        <strong>
                                            {order.table?.tableNumber ||
                                                order.table?.name ||
                                                "Not assigned"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Employee</span>
                                        <strong>
                                            {order.employee?.name || "Employee"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Customer</span>
                                        <strong>
                                            {order.customerName ||
                                                "Walk-in Customer"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Order Time</span>
                                        <strong>
                                            {order.createdAt
                                                ? new Date(
                                                    order.createdAt
                                                ).toLocaleTimeString(
                                                    "en-IN",
                                                    {
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    }
                                                )
                                                : "—"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="order-card-items">
                                    <h4>Kitchen Items</h4>

                                    {order.activeKitchenItems.map((item) => {
                                        const itemKey = `${order._id}-${item._id}`;
                                        const isProcessing =
                                            processingItemId === itemKey;

                                        return (
                                            <div
                                                className="order-card-item"
                                                key={item._id}
                                            >
                                                <div>
                                                    <span>{item.name}</span>
                                                    <strong>
                                                        × {item.quantity}
                                                    </strong>
                                                    <span
                                                        className={`kitchen-status ${String(
                                                            item.status
                                                        ).toLowerCase()}`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="order-action-btn payment"
                                                    disabled={
                                                        isProcessing || isUpdating
                                                    }
                                                    onClick={() =>
                                                        handleStatusChange(
                                                            order._id,
                                                            item,
                                                            item.status === "Pending"
                                                                ? "Preparing"
                                                                : "Ready"
                                                        )
                                                    }
                                                >
                                                    {isProcessing
                                                        ? "Updating..."
                                                        : item.status === "Pending"
                                                            ? "Start Preparing"
                                                            : "Mark as Ready"}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default KitchenOrders;
