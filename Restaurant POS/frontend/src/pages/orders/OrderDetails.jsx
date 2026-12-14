
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    useNavigate,
    useParams,
    useSearchParams
} from "react-router-dom";

import {
    FaArrowLeft,
    FaSyncAlt,
    FaPlus,
    FaMinus,
    FaEdit,
    FaTimes,
    FaSave,
    FaCreditCard,
    FaTrash
} from "react-icons/fa";

import {
    fetchOrderById,
    updateOrder,
    cancelOrder,
    updateOrderStatus,
    clearSelectedOrder,
    resetOrderStatus
} from "../../redux/slices/orderSlice";

import {
    createPayment,
    clearPaymentError
} from "../../redux/slices/paymentSlice";

import { fetchTables } from "../../redux/slices/tableSlice";
import dishService from "../../services/dishService";

import Loader from "../../components/common/Loader";
import StatusBadge from "../../components/common/StatusBadge";
import formatCurrency from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

import "./OrderDetails.css";

/* ---------------- HELPERS ---------------- */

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

const getDishId = (dish) => {
    if (!dish) return null;

    return typeof dish === "object" ? dish._id : dish;
};

const getDishesData = (response) => {
    const data =
        response?.dishes ||
        response?.data?.dishes ||
        response?.data ||
        response;

    return Array.isArray(data) ? data : [];
};

const calculatePaymentStatus = (order) => {
    if (!order) return "Unpaid";

    if (order.paymentStatus) {
        return order.paymentStatus;
    }

    const total = Number(order.totalAmount || 0);
    const paid = Number(order.amountPaid || 0);

    return total > 0 && paid >= total ? "Paid" : "Unpaid";
};

const createIdempotencyKey = () => {
    return (
        globalThis.crypto?.randomUUID?.() ||
        `PAY-${Date.now()}-${Math.random().toString(16).slice(2)}`
    );
};

/* ---------------- ORDER EDITOR ---------------- */

const OrderEditor = ({
    order,
    onSave,
    onCancel,
    isSaving
}) => {
    const [items, setItems] = useState(() =>
        (order.items || []).map((item) => ({
            dishId: getDishId(item.dish || item.dishId),
            name: item.name || item.dish?.name || "Dish",
            quantity: Number(item.quantity || 1),
            price: Number(item.price || 0),
            gstRate: Number(item.gstRate || 0)
        }))
    );

    const [availableDishes, setAvailableDishes] = useState([]);
    const [loadingDishes, setLoadingDishes] = useState(false);
    const [showDishes, setShowDishes] = useState(false);
    const [dishError, setDishError] = useState("");

    const subtotal = useMemo(
        () =>
            items.reduce(
                (total, item) =>
                    total + item.price * item.quantity,
                0
            ),
        [items]
    );

    const gstAmount = useMemo(
        () =>
            items.reduce(
                (total, item) =>
                    total +
                    (item.price * item.quantity * item.gstRate) / 100,
                0
            ),
        [items]
    );

    const grandTotal = subtotal + gstAmount;

    const updateQuantity = (index, change) => {
        setItems((currentItems) =>
            currentItems.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        quantity: Math.max(
                            1,
                            Math.min(100, item.quantity + change)
                        )
                    }
                    : item
            )
        );
    };

    const removeItem = (index) => {
        setItems((currentItems) =>
            currentItems.filter(
                (_, itemIndex) => itemIndex !== index
            )
        );
    };

    const loadDishes = async () => {
        setDishError("");
        setLoadingDishes(true);

        try {
            const response = await dishService.getDishes({
                isAvailable: true
            });

            const dishes = getDishesData(response);

            setAvailableDishes(
                dishes.filter(
                    (dish) => dish.isAvailable !== false
                )
            );

            setShowDishes(true);
        } catch (error) {
            setDishError(
                error.response?.data?.message ||
                "Unable to load available dishes."
            );
        } finally {
            setLoadingDishes(false);
        }
    };

    const addDish = (dish) => {
        if (!dish?._id || dish.isAvailable === false) return;

        setItems((currentItems) => {
            const existingIndex = currentItems.findIndex(
                (item) => item.dishId === dish._id
            );

            if (existingIndex !== -1) {
                return currentItems.map((item, index) =>
                    index === existingIndex
                        ? {
                            ...item,
                            quantity: Math.min(
                                100,
                                item.quantity + 1
                            )
                        }
                        : item
                );
            }

            return [
                ...currentItems,
                {
                    dishId: dish._id,
                    name: dish.name,
                    quantity: 1,
                    price: Number(dish.price || 0),
                    gstRate: Number(dish.gstRate || 0)
                }
            ];
        });
    };

    return (
        <section className="order-detail-card order-edit-card">
            <div className="order-section-heading">
                <div>
                    <h3>Edit Order</h3>
                    <p>
                        Update quantities, remove dishes or add more dishes.
                    </p>
                </div>
            </div>

            <div className="order-edit-items">
                {items.map((item, index) => (
                    <div
                        className="order-edit-item"
                        key={`${item.dishId}-${index}`}
                    >
                        <div className="order-edit-item-info">
                            <strong>{item.name}</strong>
                            <span>
                                {formatCurrency(item.price)} per item
                            </span>
                        </div>

                        <div className="order-quantity-control">
                            <button
                                type="button"
                                onClick={() =>
                                    updateQuantity(index, -1)
                                }
                                disabled={
                                    item.quantity <= 1 || isSaving
                                }
                                aria-label="Decrease quantity"
                            >
                                <FaMinus />
                            </button>

                            <strong>{item.quantity}</strong>

                            <button
                                type="button"
                                onClick={() =>
                                    updateQuantity(index, 1)
                                }
                                disabled={
                                    item.quantity >= 100 || isSaving
                                }
                                aria-label="Increase quantity"
                            >
                                <FaPlus />
                            </button>
                        </div>

                        <strong className="order-edit-line-total">
                            {formatCurrency(
                                item.price * item.quantity
                            )}
                        </strong>

                        <button
                            type="button"
                            className="order-detail-danger-btn"
                            onClick={() => removeItem(index)}
                            disabled={
                                isSaving || items.length <= 1
                            }
                            title="Remove dish"
                        >
                            <FaTrash />
                        </button>
                    </div>
                ))}
            </div>

            <div className="order-edit-actions">
                <button
                    type="button"
                    className="order-detail-secondary-btn"
                    onClick={loadDishes}
                    disabled={loadingDishes || isSaving}
                >
                    <FaPlus />
                    {loadingDishes
                        ? "Loading Dishes..."
                        : "Add Item"}
                </button>
            </div>

            {dishError && (
                <div className="order-details-error">
                    {dishError}
                </div>
            )}

            {showDishes && (
                <div className="order-detail-card">
                    <div className="order-section-heading">
                        <div>
                            <h3>Available Dishes</h3>
                            <p>
                                Select a dish to add it to this order.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="order-detail-secondary-btn"
                            onClick={() => setShowDishes(false)}
                            disabled={isSaving}
                        >
                            <FaTimes /> Close
                        </button>
                    </div>

                    {availableDishes.length === 0 ? (
                        <p>No available dishes found.</p>
                    ) : (
                        <div className="order-edit-items">
                            {availableDishes.map((dish) => {
                                const existingItem = items.find(
                                    (item) =>
                                        item.dishId === dish._id
                                );

                                const atLimit =
                                    existingItem?.quantity >= 100;

                                return (
                                    <div
                                        className="order-edit-item"
                                        key={dish._id}
                                    >
                                        <div className="order-edit-item-info">
                                            <strong>{dish.name}</strong>
                                            <span>
                                                {formatCurrency(dish.price)}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            className="order-detail-primary-btn"
                                            onClick={() => addDish(dish)}
                                            disabled={
                                                isSaving || atLimit
                                            }
                                        >
                                            <FaPlus />
                                            {existingItem
                                                ? "Add More"
                                                : "Add"}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            <div className="order-edit-summary">
                <div>
                    <span>Subtotal</span>
                    <strong>{formatCurrency(subtotal)}</strong>
                </div>

                <div>
                    <span>GST</span>
                    <strong>{formatCurrency(gstAmount)}</strong>
                </div>

                <div className="order-edit-grand-total">
                    <span>New Total</span>
                    <strong>{formatCurrency(grandTotal)}</strong>
                </div>
            </div>

            <div className="order-edit-actions">
                <button
                    type="button"
                    className="order-detail-primary-btn"
                    disabled={
                        isSaving ||
                        items.length === 0 ||
                        items.some(
                            (item) =>
                                !item.dishId ||
                                item.quantity < 1 ||
                                item.quantity > 100
                        )
                    }
                    onClick={() =>
                        onSave(
                            items.map((item) => ({
                                dishId: item.dishId,
                                quantity: item.quantity
                            }))
                        )
                    }
                >
                    <FaSave />
                    {isSaving ? "Saving..." : "Save Changes"}
                </button>

                <button
                    type="button"
                    className="order-detail-secondary-btn"
                    onClick={onCancel}
                    disabled={isSaving}
                >
                    <FaTimes />
                    Cancel Editing
                </button>
            </div>
        </section>
    );
};

/* ---------------- PAYMENT FORM ---------------- */

const PaymentForm = ({
    order,
    onPaymentSuccess,
    onCancel
}) => {
    const dispatch = useDispatch();

    const {
        loading,
        error
    } = useSelector((state) => state.payments);

    const totalAmount = Number(order.totalAmount || 0);
    const amountPaid = Number(order.amountPaid || 0);

    const [method, setMethod] = useState("Cash");
    const [transactionReference, setTransactionReference] =
        useState("");

    const idempotencyKey = useRef(createIdempotencyKey());

    useEffect(() => {
        dispatch(clearPaymentError());
    }, [dispatch]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (order.status !== "Completed") {
            return;
        }

        if (
            calculatePaymentStatus(order) === "Paid" ||
            amountPaid !== 0 ||
            totalAmount <= 0
        ) {
            return;
        }

        try {
            await dispatch(
                createPayment({
                    orderId: order._id,
                    amount: Number(totalAmount.toFixed(2)),
                    method,
                    idempotencyKey: idempotencyKey.current,
                    transactionReference:
                        transactionReference.trim()
                })
            ).unwrap();

            await onPaymentSuccess();
        } catch (paymentError) {
            console.error("Payment failed:", paymentError);
        }
    };

    return (
        <section className="order-detail-card order-payment-form-card">
            <div className="order-section-heading">
                <div>
                    <h3>Collect Full Payment</h3>
                    <p>
                        One complete payment is required.
                        Partial payments are not allowed.
                    </p>
                </div>
            </div>

            <div className="order-payment-balance">
                <span>Full Order Amount</span>
                <strong>{formatCurrency(totalAmount)}</strong>
            </div>

            <form
                onSubmit={handleSubmit}
                className="order-payment-form"
            >
                <div className="order-payment-field">
                    <label htmlFor="paymentAmount">
                        Payment Amount
                    </label>

                    <input
                        id="paymentAmount"
                        type="text"
                        value={formatCurrency(totalAmount)}
                        readOnly
                    />
                </div>

                <div className="order-payment-field">
                    <label htmlFor="paymentMethod">
                        Payment Method
                    </label>

                    <select
                        id="paymentMethod"
                        value={method}
                        onChange={(event) =>
                            setMethod(event.target.value)
                        }
                        disabled={loading}
                    >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                    </select>
                </div>

                {method !== "Cash" && (
                    <div className="order-payment-field">
                        <label htmlFor="transactionReference">
                            Transaction Reference
                        </label>

                        <input
                            id="transactionReference"
                            type="text"
                            value={transactionReference}
                            onChange={(event) =>
                                setTransactionReference(
                                    event.target.value
                                )
                            }
                            placeholder="Enter transaction reference"
                            disabled={loading}
                        />
                    </div>
                )}

                {error && (
                    <div className="order-details-error">
                        {error}
                    </div>
                )}

                <div className="order-edit-actions">
                    <button
                        type="submit"
                        className="order-detail-primary-btn"
                        disabled={
                            loading ||
                            totalAmount <= 0 ||
                            amountPaid !== 0 ||
                            order.status !== "Completed"
                        }
                    >
                        <FaCreditCard />
                        {loading
                            ? "Processing..."
                            : "Collect Full Payment"}
                    </button>

                    <button
                        type="button"
                        className="order-detail-secondary-btn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        <FaTimes />
                        Close
                    </button>
                </div>
            </form>
        </section>
    );
};

/* ---------------- ORDER DETAILS PAGE ---------------- */

const OrderDetails = () => {
    const { id } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const {
        selectedOrder,
        isLoading,
        isUpdating,
        isCancelling,
        isError,
        message
    } = useSelector((state) => state.orders);

    const { user } = useSelector((state) => state.auth);

    const isEmployee = user?.role === "Employee";
    const basePath = "/employee";
    const action = searchParams.get("action");

    useEffect(() => {
        dispatch(fetchOrderById(id));

        return () => {
            dispatch(clearSelectedOrder());
            dispatch(resetOrderStatus());
            dispatch(clearPaymentError());
        };
    }, [dispatch, id]);

    const refreshOrder = useCallback(async () => {
        const results = await Promise.allSettled([
            dispatch(fetchOrderById(id)).unwrap(),
            dispatch(fetchTables())
        ]);

        const failed = results.filter(
            (result) => result.status === "rejected"
        );

        if (failed.length > 0) {
            console.error(
                "Some POS data could not be refreshed:",
                failed
            );
        }
    }, [dispatch, id]);

    const closeAction = () => {
        setSearchParams({});
    };

    const paymentStatus = calculatePaymentStatus(selectedOrder);

    const totalAmount = Number(
        selectedOrder?.totalAmount || 0
    );

    const amountPaid = Number(
        selectedOrder?.amountPaid || 0
    );

    const canEditOrder =
        selectedOrder &&
        isEmployee &&
        paymentStatus === "Unpaid" &&
        amountPaid === 0 &&
        !["Completed", "Cancelled"].includes(
            selectedOrder.status
        );

    const canMakePayment =
        selectedOrder &&
        isEmployee &&
        selectedOrder.status === "Completed" &&
        paymentStatus === "Unpaid" &&
        amountPaid === 0 &&
        totalAmount > 0;

    const nextStatuses = selectedOrder && isEmployee
        ? getNextStatuses(selectedOrder.status)
        : [];

    const remainingBalance = Math.max(
        0,
        totalAmount - amountPaid
    );

    const handleSaveOrder = async (items) => {
        try {
            await dispatch(
                updateOrder({
                    id,
                    orderData: { items }
                })
            ).unwrap();

            closeAction();
            await refreshOrder();
        } catch (error) {
            console.error("Update order error:", error);
        }
    };

    const handleCancelOrder = async () => {
        if (!canEditOrder || isCancelling) return;

        const confirmed = window.confirm(
            `Are you sure you want to cancel order ${selectedOrder.orderId}?`
        );

        if (!confirmed) return;

        try {
            await dispatch(cancelOrder(id)).unwrap();

            closeAction();
            await refreshOrder();
        } catch (error) {
            console.error("Cancel order error:", error);
        }
    };

    const handleStatusUpdate = async (status) => {
        if (
            !isEmployee ||
            !getNextStatuses(selectedOrder.status).includes(status)
        ) {
            return;
        }

        try {
            await dispatch(
                updateOrderStatus({ id, status })
            ).unwrap();

            await refreshOrder();
        } catch (error) {
            console.error("Order status update error:", error);
        }
    };

    const handlePaymentSuccess = async () => {
        closeAction();
        await refreshOrder();
        navigate("/employee/orders");
    };

    if (isLoading && !selectedOrder) {
        return <Loader />;
    }

    if (!selectedOrder) {
        return (
            <div className="order-details-page">
                <button
                    type="button"
                    className="order-back-btn"
                    onClick={() =>
                        navigate(`${basePath}/orders`)
                    }
                >
                    <FaArrowLeft /> Back to Orders
                </button>

                <div className="order-details-empty">
                    <h3>Order Not Found</h3>

                    <p>
                        {message ||
                            "Unable to load order details."}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            dispatch(fetchOrderById(id))
                        }
                    >
                        <FaSyncAlt /> Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="order-details-page">
            <div className="order-details-header">
                <div>
                    <button
                        type="button"
                        className="order-back-btn"
                        onClick={() =>
                            navigate(`${basePath}/orders`)
                        }
                    >
                        <FaArrowLeft /> Back to Orders
                    </button>

                    <h1>Order Details</h1>
                    <p>{selectedOrder.orderId}</p>
                </div>

                <StatusBadge status={selectedOrder.status} />
            </div>

            {isError && (
                <div className="order-details-error">
                    {message || "Something went wrong."}
                </div>
            )}

            <div className="order-details-top-actions">
                <button
                    type="button"
                    className="order-detail-secondary-btn"
                    onClick={refreshOrder}
                >
                    <FaSyncAlt /> Refresh
                </button>

                {canEditOrder && (
                    <button
                        type="button"
                        className="order-detail-primary-btn"
                        onClick={() =>
                            setSearchParams({ action: "edit" })
                        }
                    >
                        <FaEdit /> Edit Order
                    </button>
                )}

                {canEditOrder && (
                    <button
                        type="button"
                        className="order-detail-danger-btn"
                        onClick={handleCancelOrder}
                        disabled={isCancelling}
                    >
                        <FaTimes />
                        {isCancelling
                            ? "Cancelling..."
                            : "Cancel Order"}
                    </button>
                )}

                {canMakePayment && (
                    <button
                        type="button"
                        className="order-detail-primary-btn"
                        onClick={() =>
                            setSearchParams({ action: "payment" })
                        }
                    >
                        <FaCreditCard /> Make Payment
                    </button>
                )}
            </div>

            {action === "edit" && canEditOrder && (
                <OrderEditor
                    key={selectedOrder._id}
                    order={selectedOrder}
                    onSave={handleSaveOrder}
                    onCancel={closeAction}
                    isSaving={isUpdating}
                />
            )}

            {action === "payment" && canMakePayment && (
                <PaymentForm
                    key={selectedOrder._id}
                    order={selectedOrder}
                    onPaymentSuccess={handlePaymentSuccess}
                    onCancel={closeAction}
                />
            )}

            <div className="order-details-grid">
                <section className="order-detail-card">
                    <h3>Order Information</h3>

                    <div className="order-detail-row">
                        <span>Order ID</span>
                        <strong>{selectedOrder.orderId}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Table</span>
                        <strong>
                            {selectedOrder.table?.tableNumber
                                ? `Table ${selectedOrder.table.tableNumber}`
                                : selectedOrder.table?.name || "-"}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Employee</span>
                        <strong>
                            {selectedOrder.employee?.name ||
                                selectedOrder.createdBy?.name ||
                                "-"}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Customer</span>
                        <strong>
                            {selectedOrder.customerName || "-"}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Created At</span>
                        <strong>
                            {formatDate(selectedOrder.createdAt)}
                        </strong>
                    </div>
                </section>

                <section className="order-detail-card">
                    <h3>Payment Information</h3>

                    <div className="order-detail-row">
                        <span>Payment Status</span>

                        <strong
                            className={`order-payment-status ${paymentStatus
                                .toLowerCase()
                                .replace(/\s+/g, "-")}`}
                        >
                            {paymentStatus}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Amount Paid</span>
                        <strong>
                            {formatCurrency(amountPaid)}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Subtotal</span>
                        <strong>
                            {formatCurrency(
                                selectedOrder.subtotal || 0
                            )}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>GST</span>
                        <strong>
                            {formatCurrency(
                                selectedOrder.gstAmount || 0
                            )}
                        </strong>
                    </div>

                    <div className="order-detail-total">
                        <span>Total Amount</span>
                        <strong>
                            {formatCurrency(totalAmount)}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Remaining Balance</span>
                        <strong>
                            {formatCurrency(remainingBalance)}
                        </strong>
                    </div>

                    {paymentStatus === "Paid" && (
                        <div className="order-payment-paid-message">
                            <strong>Paid</strong>
                            <span>
                                Payment completed successfully.
                            </span>
                        </div>
                    )}
                </section>
            </div>

            <section className="order-detail-card order-items-card">
                <h3>Ordered Items</h3>

                <div className="order-items-table-wrapper">
                    <table className="order-items-table">
                        <thead>
                            <tr>
                                <th>Dish</th>
                                <th>Quantity</th>
                                <th>Price</th>
                                <th>GST</th>
                                <th>Total</th>
                            </tr>
                        </thead>

                        <tbody>
                            {selectedOrder.items?.length > 0 ? (
                                selectedOrder.items.map(
                                    (item, index) => (
                                        <tr
                                            key={
                                                item._id ||
                                                getDishId(item.dish) ||
                                                index
                                            }
                                        >
                                            <td>
                                                {item.name ||
                                                    item.dish?.name ||
                                                    "Dish"}
                                            </td>

                                            <td>{item.quantity}</td>

                                            <td>
                                                {formatCurrency(
                                                    item.price || 0
                                                )}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    item.gstAmount || 0
                                                )}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    Number(item.subtotal || 0) +
                                                    Number(item.gstAmount || 0)
                                                )}
                                            </td>
                                        </tr>
                                    )
                                )
                            ) : (
                                <tr>
                                    <td colSpan="5">
                                        No order items found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {nextStatuses.length > 0 && (
                <section className="order-detail-card order-status-actions">
                    <h3>Update Order Status</h3>

                    <div className="order-status-buttons">
                        {nextStatuses.map((status) => (
                            <button
                                key={status}
                                type="button"
                                disabled={isUpdating}
                                className={`order-status-btn ${status.toLowerCase()}`}
                                onClick={() =>
                                    handleStatusUpdate(status)
                                }
                            >
                                {isUpdating
                                    ? "Updating..."
                                    : status}
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default OrderDetails;
