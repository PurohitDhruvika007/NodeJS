
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaEye,
    FaPlus,
    FaSearch,
    FaSyncAlt,
    FaShoppingBag,
    FaEdit,
    FaTimes,
    FaCreditCard,
    FaCheck,
    FaMapMarkerAlt
} from "react-icons/fa";

import api from "../../services/api";

import {
    fetchOrders,
    cancelOrder,
    updateOrderStatus
} from "../../redux/slices/orderSlice";

import Loader from "../../components/common/Loader";
import StatusBadge from "../../components/common/StatusBadge";
import { formatDate } from "../../utils/formatDate";
import formatCurrency from "../../utils/formatCurrency";

import "./Orders.css";

const getNextStatuses = (status) => {
    const transitions = {
        Pending: ["Preparing"],
        Preparing: ["Ready"],
        Ready: ["Completed"],
        Completed: [],
        Cancelled: []
    };

    return transitions[status] || [];
};

const isPaidOrder = (order) => {
    return (
        order.paymentStatus === "Paid" ||
        order.payment?.status === "Success"
    );
};

const isVisibleInActiveOrders = (order) => {
    return (
        order.status !== "Cancelled" &&
        !isPaidOrder(order)
    );
};

const isOnlineOrder = (order) => {
    return order.orderType === "Online";
};

const getOnlineOrdersFromResponse = (response) => {
    const data = response?.data?.data ?? response?.data;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.orders)) {
        return data.orders;
    }

    if (Array.isArray(data?.onlineOrders)) {
        return data.onlineOrders;
    }

    return [];
};

const Orders = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user } = useSelector((state) => state.auth);

    const isManager = user?.role === "Manager";
    const basePath = isManager ? "/manager/orders" : "/employee/orders";

    const {
        orders = [],
        isLoading,
        isError,
        isCancelling,
        isUpdating,
        message
    } = useSelector((state) => state.orders);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [processingOrderId, setProcessingOrderId] = useState("");

    const [newOnlineOrders, setNewOnlineOrders] = useState([]);
    const [onlineOrdersError, setOnlineOrdersError] = useState("");
    const [onlineOrdersLoading, setOnlineOrdersLoading] = useState(false);

    useEffect(() => {
        dispatch(fetchOrders());
    }, [dispatch]);

    useEffect(() => {
        if (!isManager) return undefined;

        let cancelled = false;

        const loadOnlineOrders = async () => {
            try {
                const response = await api.get("/orders/online");

                if (cancelled) return;

                const onlineOrders = getOnlineOrdersFromResponse(response);

                setNewOnlineOrders(
                    onlineOrders.filter(
                        (order) =>
                            order.onlineOrderStatus === "New" &&
                            order.status !== "Cancelled"
                    )
                );

                setOnlineOrdersError("");
            } catch (error) {
                if (!cancelled) {
                    setOnlineOrdersError(
                        error.response?.data?.message ||
                        "Unable to load new online orders."
                    );
                }
            }
        };

        loadOnlineOrders();

        return () => {
            cancelled = true;
        };
    }, [isManager]);

    const refreshOnlineOrders = async () => {
        if (!isManager) return;

        setOnlineOrdersLoading(true);
        setOnlineOrdersError("");

        try {
            const response = await api.get("/orders/online");
            const onlineOrders = getOnlineOrdersFromResponse(response);

            setNewOnlineOrders(
                onlineOrders.filter(
                    (order) =>
                        order.onlineOrderStatus === "New" &&
                        order.status !== "Cancelled"
                )
            );
        } catch (error) {
            setOnlineOrdersError(
                error.response?.data?.message ||
                "Unable to refresh online orders."
            );
        } finally {
            setOnlineOrdersLoading(false);
        }
    };

    const activeOrders = useMemo(() => {
        const mergedOrders = [...orders];

        newOnlineOrders.forEach((onlineOrder) => {
            const alreadyExists = mergedOrders.some(
                (order) => order._id === onlineOrder._id
            );

            if (!alreadyExists) {
                mergedOrders.push(onlineOrder);
            }
        });

        return mergedOrders.filter(isVisibleInActiveOrders);
    }, [orders, newOnlineOrders]);

    const displayOrderNumbers = useMemo(() => {
        const sortedOrders = [...activeOrders].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        return new Map(
            sortedOrders.map((order, index) => [
                order._id,
                `ORD-${String(index + 1).padStart(3, "0")}`
            ])
        );
    }, [activeOrders]);

    const loadOrders = () => {
        dispatch(fetchOrders());

        if (isManager) {
            refreshOnlineOrders();
        }
    };

    const filteredOrders = useMemo(() => {
        return activeOrders.filter((order) => {
            const searchText = search.trim().toLowerCase();

            const orderId = String(order.orderId || "").toLowerCase();
            const displayOrderId = String(
                displayOrderNumbers.get(order._id) || ""
            ).toLowerCase();

            const tableNumber = String(
                order.table?.tableNumber || ""
            ).toLowerCase();

            const orderType = String(
                order.orderType || "Dine-in"
            ).toLowerCase();

            const customerName = String(
                order.customerName || ""
            ).toLowerCase();

            const customerPhone = String(
                order.customerPhone || ""
            ).toLowerCase();

            const matchesSearch =
                !searchText ||
                orderId.includes(searchText) ||
                displayOrderId.includes(searchText) ||
                tableNumber.includes(searchText) ||
                orderType.includes(searchText) ||
                customerName.includes(searchText) ||
                customerPhone.includes(searchText);

            const matchesStatus =
                statusFilter === "All" ||
                order.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [activeOrders, search, statusFilter, displayOrderNumbers]);

    const pendingOrders = activeOrders.filter(
        (order) => order.status === "Pending"
    ).length;

    const preparingOrders = activeOrders.filter(
        (order) => order.status === "Preparing"
    ).length;

    const readyOrders = activeOrders.filter(
        (order) => order.status === "Ready"
    ).length;

    const getTotalItems = (items = []) => {
        return items.reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );
    };

    const canEditOrder = (order) => {
        return (
            order.paymentStatus === "Unpaid" &&
            Number(order.amountPaid || 0) === 0 &&
            !["Cancelled", "Completed"].includes(order.status)
        );
    };

    const canMakePayment = (order) => {
        const isTakeaway = order.orderType === "Takeaway";

        return (
            order.status === "Completed" &&
            order.paymentStatus === "Unpaid" &&
            Number(order.amountPaid || 0) === 0 &&
            Number(order.totalAmount || 0) > 0 &&
            (isManager || !isTakeaway)
        );
    };

    const handleViewOrder = (order) => {
        navigate(`${basePath}/${order._id}`);
    };

    const handleEditOrder = (order) => {
        navigate(`${basePath}/${order._id}?action=edit`);
    };

    const handlePayment = (order) => {
        navigate(`${basePath}/${order._id}?action=payment`);
    };

    const handleCancelOrder = async (order) => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel order ${order.orderId}?`
        );

        if (!confirmed) return;

        setProcessingOrderId(order._id);

        try {
            await dispatch(cancelOrder(order._id)).unwrap();
        } catch {
            // Redux state displays the error.
        } finally {
            setProcessingOrderId("");
        }
    };

    const handleStatusChange = async (order, status) => {
        if (
            !status ||
            status === order.status ||
            !getNextStatuses(order.status).includes(status)
        ) {
            return;
        }

        setProcessingOrderId(order._id);

        try {
            await dispatch(
                updateOrderStatus({
                    id: order._id,
                    status
                })
            ).unwrap();

            if (isOnlineOrder(order)) {
                await refreshOnlineOrders();
            }
        } catch {
            // Redux state displays the error.
        } finally {
            setProcessingOrderId("");
        }
    };

    const handleOnlineOrderAction = async (order, action) => {
        const actionLabel = action === "accept" ? "accept" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${actionLabel} this online order?`
        );

        if (!confirmed) return;

        setProcessingOrderId(order._id);
        setOnlineOrdersError("");

        try {
            await api.patch(`/orders/online/${order._id}/${action}`);

            setNewOnlineOrders((previous) =>
                previous.filter((item) => item._id !== order._id)
            );

            await dispatch(fetchOrders()).unwrap();

            await refreshOnlineOrders();
        } catch (error) {
            setOnlineOrdersError(
                error.response?.data?.message ||
                `Unable to ${actionLabel} online order.`
            );
        } finally {
            setProcessingOrderId("");
        }
    };

    if (isLoading && orders.length === 0) {
        return <Loader />;
    }

    return (
        <div className="orders-page">
            <div className="orders-header">
                <div>
                    <h1>Orders</h1>
                    <p>Manage and track restaurant orders.</p>
                </div>

                <div className="orders-header-actions">
                    <button
                        type="button"
                        className="orders-refresh-btn"
                        onClick={loadOrders}
                        disabled={isLoading || onlineOrdersLoading}
                    >
                        <FaSyncAlt />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="orders-create-btn"
                        onClick={() => navigate(`${basePath}/create`)}
                    >
                        <FaPlus />
                        Create Order
                    </button>
                </div>
            </div>

            {isError && (
                <div className="orders-error">
                    {message || "Unable to process the order request."}
                </div>
            )}

            {onlineOrdersError && (
                <div className="orders-error">
                    {onlineOrdersError}
                </div>
            )}

            {(isCancelling || isUpdating || processingOrderId) && (
                <div className="orders-processing">
                    Updating order...
                </div>
            )}

            <div className="orders-stats">
                <div className="orders-stat-card">
                    <div className="orders-stat-icon">
                        <FaShoppingBag />
                    </div>
                    <div>
                        <span>Active Orders</span>
                        <h3>{activeOrders.length}</h3>
                    </div>
                </div>

                <div className="orders-stat-card">
                    <div className="orders-stat-icon pending">
                        <FaShoppingBag />
                    </div>
                    <div>
                        <span>Pending</span>
                        <h3>{pendingOrders}</h3>
                    </div>
                </div>

                <div className="orders-stat-card">
                    <div className="orders-stat-icon preparing">
                        <FaShoppingBag />
                    </div>
                    <div>
                        <span>Preparing</span>
                        <h3>{preparingOrders}</h3>
                    </div>
                </div>

                <div className="orders-stat-card">
                    <div className="orders-stat-icon completed">
                        <FaShoppingBag />
                    </div>
                    <div>
                        <span>Ready</span>
                        <h3>{readyOrders}</h3>
                    </div>
                </div>
            </div>

            <div className="orders-content">
                <div className="orders-toolbar">
                    <div className="orders-search">
                        <FaSearch />
                        <input
                            type="search"
                            placeholder="Search order ID, table, customer or order type..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(event.target.value)
                        }
                    >
                        <option value="All">All Status</option>
                        <option value="Pending">Pending</option>
                        <option value="Preparing">Preparing</option>
                        <option value="Ready">Ready</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                    </select>
                </div>

                {filteredOrders.length === 0 ? (
                    <div className="orders-empty">
                        <FaShoppingBag />
                        <h3>No Orders Found</h3>
                        <p>
                            {activeOrders.length === 0
                                ? "There are no active orders available."
                                : "Try changing your search or status filter."}
                        </p>
                    </div>
                ) : (
                    <div className="orders-cards-grid">
                        {filteredOrders.map((order) => {
                            const editable = canEditOrder(order);
                            const isProcessing =
                                processingOrderId === order._id;

                            const nextStatuses =
                                getNextStatuses(order.status);

                            const paymentStatus =
                                order.paymentStatus || "Unpaid";

                            const orderType =
                                order.orderType || "Dine-in";

                            const isOnline = isOnlineOrder(order);
                            const isNewOnlineOrder =
                                isManager &&
                                isOnline &&
                                order.onlineOrderStatus === "New";

                            return (
                                <article
                                    className="order-card"
                                    key={order._id}
                                >
                                    <div className="order-card-header">
                                        <div>
                                            <span className="order-card-label">
                                                Order ID
                                            </span>
                                            <h3>
                                                {displayOrderNumbers.get(order._id)}
                                            </h3>
                                        </div>

                                        <StatusBadge status={order.status} />
                                    </div>

                                    {isOnline && (
                                        <div
                                            style={{
                                                padding: "12px",
                                                marginBottom: "14px",
                                                borderRadius: "8px",
                                                background: "#f5f3ff",
                                                border: "1px solid #e5e0ff"
                                            }}
                                        >
                                            <strong
                                                style={{
                                                    display: "block",
                                                    marginBottom: "8px",
                                                    color: "#5542a5"
                                                }}
                                            >
                                                Online Order
                                                {order.orderSource
                                                    ? ` - ${order.orderSource}`
                                                    : ""}
                                            </strong>

                                            <div
                                                style={{
                                                    display: "grid",
                                                    gap: "6px",
                                                    fontSize: "13px"
                                                }}
                                            >
                                                <span>
                                                    Customer:{" "}
                                                    <strong>
                                                        {order.customerName || "-"}
                                                    </strong>
                                                </span>

                                                <span>
                                                    Phone:{" "}
                                                    <strong>
                                                        {order.customerPhone || "-"}
                                                    </strong>
                                                </span>

                                                {order.deliveryAddress && (
                                                    <span>
                                                        <FaMapMarkerAlt />{" "}
                                                        {typeof order.deliveryAddress === "string"
                                                            ? order.deliveryAddress
                                                            : [
                                                                order.deliveryAddress.address,
                                                                order.deliveryAddress.city,
                                                                order.deliveryAddress.pincode
                                                            ]
                                                                .filter(Boolean)
                                                                .join(", ")}
                                                    </span>
                                                )}

                                                {order.deliveryInstructions && (
                                                    <span>
                                                        Instructions:{" "}
                                                        {order.deliveryInstructions}
                                                    </span>
                                                )}

                                                <span>
                                                    Online Status:{" "}
                                                    <strong>
                                                        {order.onlineOrderStatus || "New"}
                                                    </strong>
                                                </span>

                                                {order.paymentMethod && (
                                                    <span>
                                                        Payment Method:{" "}
                                                        <strong>
                                                            {order.paymentMethod}
                                                        </strong>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div className="order-card-info">
                                        <div>
                                            <span>Order Type</span>
                                            <strong>{orderType}</strong>
                                        </div>

                                        <div>
                                            <span>Table</span>
                                            <strong>
                                                {order.table?.tableNumber
                                                    ? `Table ${order.table.tableNumber}`
                                                    : orderType === "Takeaway"
                                                        ? "Takeaway"
                                                        : orderType === "Online"
                                                            ? "Delivery"
                                                            : "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Total Items</span>
                                            <strong>
                                                {getTotalItems(order.items)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Order Date</span>
                                            <strong>
                                                {formatDate(order.createdAt)}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="order-card-items">
                                        <h4>Order Items</h4>

                                        {order.items?.slice(0, 3).map(
                                            (item, index) => (
                                                <div
                                                    className="order-card-item"
                                                    key={`${order._id}-${item.dish?._id || item.dish || index}`}
                                                >
                                                    <span>{item.name}</span>
                                                    <strong>
                                                        × {item.quantity}
                                                    </strong>
                                                </div>
                                            )
                                        )}

                                        {order.items?.length > 3 && (
                                            <span className="order-more-items">
                                                + {order.items.length - 3} more items
                                            </span>
                                        )}
                                    </div>

                                    <div className="order-card-payment">
                                        <div>
                                            <span>Order Amount</span>
                                            <strong>
                                                {formatCurrency(order.totalAmount)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Paid</span>
                                            <strong>
                                                {formatCurrency(order.amountPaid || 0)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Payment Status</span>
                                            <strong
                                                className={`order-payment-status ${paymentStatus
                                                    .toLowerCase()
                                                    .replace(/\s+/g, "-")}`}
                                            >
                                                {paymentStatus}
                                            </strong>
                                        </div>
                                    </div>

                                    {!isNewOnlineOrder && (
                                        <div className="order-card-status-control">
                                            <label htmlFor={`status-${order._id}`}>
                                                Update Order Status
                                            </label>

                                            <select
                                                id={`status-${order._id}`}
                                                value={order.status}
                                                disabled={
                                                    isProcessing ||
                                                    nextStatuses.length === 0
                                                }
                                                onChange={(event) =>
                                                    handleStatusChange(
                                                        order,
                                                        event.target.value
                                                    )
                                                }
                                            >
                                                <option value={order.status}>
                                                    {order.status}
                                                </option>

                                                {nextStatuses.map((status) => (
                                                    <option
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {status}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {isNewOnlineOrder ? (
                                        <div
                                            className="order-card-actions"
                                            style={{
                                                display: "flex",
                                                gap: "10px",
                                                marginTop: "15px"
                                            }}
                                        >
                                            <button
                                                type="button"
                                                className="order-action-btn cancel"
                                                disabled={isProcessing}
                                                onClick={() =>
                                                    handleOnlineOrderAction(
                                                        order,
                                                        "reject"
                                                    )
                                                }
                                            >
                                                <FaTimes />
                                                Reject
                                            </button>

                                            <button
                                                type="button"
                                                className="order-action-btn payment"
                                                disabled={isProcessing}
                                                onClick={() =>
                                                    handleOnlineOrderAction(
                                                        order,
                                                        "accept"
                                                    )
                                                }
                                            >
                                                <FaCheck />
                                                Accept
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="order-card-actions">
                                            <button
                                                type="button"
                                                className="order-action-btn view"
                                                onClick={() =>
                                                    handleViewOrder(order)
                                                }
                                            >
                                                <FaEye />
                                                View
                                            </button>

                                            <button
                                                type="button"
                                                className="order-action-btn edit"
                                                disabled={
                                                    !editable || isProcessing
                                                }
                                                onClick={() =>
                                                    handleEditOrder(order)
                                                }
                                            >
                                                <FaEdit />
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="order-action-btn cancel"
                                                disabled={
                                                    !editable || isProcessing
                                                }
                                                onClick={() =>
                                                    handleCancelOrder(order)
                                                }
                                            >
                                                <FaTimes />
                                                Cancel
                                            </button>

                                            {canMakePayment(order) && (
                                                <button
                                                    type="button"
                                                    className="order-action-btn payment"
                                                    disabled={isProcessing}
                                                    onClick={() =>
                                                        handlePayment(order)
                                                    }
                                                >
                                                    <FaCreditCard />
                                                    Make Payment
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Orders;
