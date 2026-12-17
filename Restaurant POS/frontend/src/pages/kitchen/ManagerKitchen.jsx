
import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrders } from "../../redux/slices/orderSlice";
import Loader from "../../components/common/Loader";
import "./ManagerKitchen.css";

const ACTIVE_STATUSES = ["Pending", "Preparing", "Ready"];

const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const getItems = (order) => {
    const kitchenItems = Array.isArray(order.kitchenItems)
        ? order.kitchenItems
        : [];

    if (kitchenItems.length > 0) {
        return kitchenItems
            .filter((item) => Number(item.quantity) > 0)
            .map((item) => ({
                id: item._id,
                name: item.name || item.dish?.name || "Dish",
                quantity: item.quantity || 1,
                status: item.status || "Pending"
            }));
    }

    return (order.items || []).map((item, index) => ({
        id: item._id || index,
        name: item.name || item.dish?.name || "Dish",
        quantity: item.quantity || 1,
        status: order.status || "Pending"
    }));
};

const ManagerKitchen = () => {
    const dispatch = useDispatch();

    const {
        orders = [],
        isLoading,
        isError,
        message
    } = useSelector((state) => state.orders);

    const loadOrders = useCallback(() => {
        dispatch(fetchOrders({ activeOnly: "false" }));
    }, [dispatch]);

    useEffect(() => {
        loadOrders();

        const interval = setInterval(() => {
            loadOrders();
        }, 5000);

        return () => {
            clearInterval(interval);
        };
    }, [loadOrders]);

    const statistics = useMemo(() => {
        return {
            active: orders.filter((order) =>
                ACTIVE_STATUSES.includes(order.status)
            ).length,

            completed: orders.filter(
                (order) => order.status === "Completed"
            ).length,

            cancelled: orders.filter(
                (order) => order.status === "Cancelled"
            ).length
        };
    }, [orders]);

    const activeOrders = useMemo(() => {
        return orders
            .filter((order) =>
                ACTIVE_STATUSES.includes(order.status)
            )
            .sort(
                (a, b) =>
                    new Date(b.createdAt) - new Date(a.createdAt)
            );
    }, [orders]);

    const displayOrderNumbers = useMemo(() => {
        const sortedOrders = [...orders].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        return new Map(
            sortedOrders.map((order, index) => [
                order._id,
                `ORD-${String(index + 1).padStart(3, "0")}`
            ])
        );
    }, [orders]);

    if (isLoading && orders.length === 0) {
        return <Loader />;
    }

    return (
        <div className="manager-kitchen-page">
            <div className="manager-kitchen-header">
                <div>
                    <h2>Kitchen Management</h2>
                    <p>Monitor active kitchen orders and their progress.</p>
                </div>

                <button
                    type="button"
                    className="manager-kitchen-refresh"
                    onClick={loadOrders}
                    disabled={isLoading}
                >
                    Refresh
                </button>
            </div>

            <div className="manager-kitchen-stats">
                <div className="manager-kitchen-stat active">
                    <span>Active Orders</span>
                    <strong>{statistics.active}</strong>
                </div>

                <div className="manager-kitchen-stat completed">
                    <span>Completed Orders</span>
                    <strong>{statistics.completed}</strong>
                </div>

                <div className="manager-kitchen-stat cancelled">
                    <span>Cancelled Orders</span>
                    <strong>{statistics.cancelled}</strong>
                </div>
            </div>

            <div className="manager-kitchen-section">
                <div className="manager-kitchen-section-header">
                    <div>
                        <h3>Active Orders</h3>
                        <p>
                            {activeOrders.length} active orders currently
                            in the kitchen.
                        </p>
                    </div>
                </div>

                {isError && (
                    <div className="manager-kitchen-error">
                        {message || "Unable to load kitchen orders."}
                    </div>
                )}

                {!isError && activeOrders.length === 0 && (
                    <div className="manager-kitchen-empty">
                        <h3>No Active Orders</h3>
                        <p>New employee orders will appear here.</p>
                    </div>
                )}

                <div className="manager-kitchen-orders">
                    {activeOrders.map((order) => {
                        const items = getItems(order);

                        return (
                            <div
                                className="manager-kitchen-order-card"
                                key={order._id}
                            >
                                <div className="manager-kitchen-order-top">
                                    <div>
                                        <span className="manager-kitchen-token-label">
                                            Kitchen Token
                                        </span>

                                        <h3>
                                            #{displayOrderNumbers.get(order._id)}
                                        </h3>
                                    </div>

                                    <span
                                        className={`manager-kitchen-order-status ${String(
                                            order.status || "Pending"
                                        ).toLowerCase()}`}
                                    >
                                        {order.status || "Pending"}
                                    </span>
                                </div>

                                <div className="manager-kitchen-order-info">
                                    <div>
                                        <span>Customer</span>
                                        <strong>
                                            {order.customerName || "Walk-in Customer"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Employee</span>
                                        <strong>
                                            {order.employee?.name || "N/A"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Order Date</span>
                                        <strong>
                                            {formatDate(order.createdAt)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Table</span>
                                        <strong>
                                            {order.table?.tableNumber
                                                ? `Table ${order.table.tableNumber}`
                                                : order.table?.name || "N/A"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="manager-kitchen-dishes">
                                    <h4>Order Dishes</h4>

                                    {items.map((item, itemIndex) => (
                                        <div
                                            className="manager-kitchen-dish-row"
                                            key={item.id || itemIndex}
                                        >
                                            <div className="manager-kitchen-dish-name">
                                                <strong>{item.name}</strong>
                                                <span>Qty: {item.quantity}</span>
                                            </div>

                                            <span
                                                className={`manager-kitchen-item-status ${String(
                                                    item.status
                                                ).toLowerCase()}`}
                                            >
                                                {item.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default ManagerKitchen;
