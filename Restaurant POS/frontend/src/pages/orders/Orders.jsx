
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
    FaCreditCard
} from "react-icons/fa";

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

    useEffect(() => {
        dispatch(fetchOrders());
    }, [dispatch]);

    const activeOrders = useMemo(() => {
        return orders.filter(isVisibleInActiveOrders);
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

    const loadOrders = () => {
        dispatch(fetchOrders());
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

            const matchesSearch =
                !searchText ||
                orderId.includes(searchText) ||
                displayOrderId.includes(searchText) ||
                tableNumber.includes(searchText) ||
                orderType.includes(searchText);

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
        } catch {
            // Redux state displays the error.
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
                        disabled={isLoading}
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

            {(isCancelling || isUpdating) && (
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
                            placeholder="Search order ID, table or order type..."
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
