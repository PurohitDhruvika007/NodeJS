
import { useEffect, useMemo, useState } from "react";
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
    FaCreditCard
} from "react-icons/fa";

import {
    fetchOrderById,
    updateOrder,
    cancelOrder,
    updateOrderStatus,
    clearSelectedOrder,
    resetOrderStatus
} from "../../redux/slices/orderSlice";

import api from "../../services/api";
import Loader from "../../components/common/Loader";
import StatusBadge from "../../components/common/StatusBadge";
import formatCurrency from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

import "./OrderDetails.css";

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

const OrderEditor = ({ order, onSave, onCancel, isSaving }) => {
    const [items, setItems] = useState(() =>
        (order.items || []).map((item) => ({
            dishId: getDishId(item.dish),
            name: item.name,
            quantity: Number(item.quantity || 1),
            price: Number(item.price || 0),
            gstRate: Number(item.gstRate || 0)
        }))
    );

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

    return (
        <section className="order-detail-card order-edit-card">
            <div className="order-section-heading">
                <div>
                    <h3>Edit Order</h3>
                    <p>Adjust the quantity of each ordered dish.</p>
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
                                onClick={() => updateQuantity(index, -1)}
                                disabled={item.quantity <= 1 || isSaving}
                                aria-label={`Decrease ${item.name} quantity`}
                            >
                                <FaMinus />
                            </button>

                            <strong>{item.quantity}</strong>

                            <button
                                type="button"
                                onClick={() => updateQuantity(index, 1)}
                                disabled={item.quantity >= 100 || isSaving}
                                aria-label={`Increase ${item.name} quantity`}
                            >
                                <FaPlus />
                            </button>
                        </div>

                        <strong className="order-edit-line-total">
                            {formatCurrency(item.price * item.quantity)}
                        </strong>
                    </div>
                ))}
            </div>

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
                    <strong>
                        {formatCurrency(subtotal + gstAmount)}
                    </strong>
                </div>
            </div>

            <div className="order-edit-actions">
                <button
                    type="button"
                    className="order-detail-primary-btn"
                    disabled={
                        isSaving ||
                        items.length === 0 ||
                        items.some((item) => !item.dishId)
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

const PaymentForm = ({ order, onPaymentSuccess, onCancel }) => {
    const remainingAmount = Math.max(
        0,
        Number(
            (
                Number(order.totalAmount || 0) -
                Number(order.amountPaid || 0)
            ).toFixed(2)
        )
    );

    const [amount, setAmount] = useState(
        remainingAmount.toFixed(2)
    );
    const [method, setMethod] = useState("Cash");
    const [transactionReference, setTransactionReference] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setPaymentError("");

        const paymentAmount = Number(amount);

        if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
            setPaymentError("Enter a valid payment amount.");
            return;
        }

        if (paymentAmount > remainingAmount + 0.001) {
            setPaymentError(
                `Amount cannot exceed the remaining balance of ${formatCurrency(remainingAmount)}.`
            );
            return;
        }

        setIsSaving(true);

        try {
            const idempotencyKey =
                globalThis.crypto?.randomUUID?.() ||
                `PAY-${Date.now()}-${Math.random().toString(16).slice(2)}`;

            await api.post("/payments", {
                orderId: order._id,
                amount: Number(paymentAmount.toFixed(2)),
                method,
                idempotencyKey,
                transactionReference: transactionReference.trim()
            });

            await onPaymentSuccess();
        } catch (error) {
            setPaymentError(
                error.response?.data?.message ||
                "Unable to process payment. Please try again."
            );

            setIsSaving(false);
        }
    };

    return (
        <section className="order-detail-card order-payment-form-card">
            <div className="order-section-heading">
                <div>
                    <h3>Make Payment</h3>
                    <p>Collect full or partial payment for this order.</p>
                </div>
            </div>

            <div className="order-payment-balance">
                <span>Remaining Balance</span>
                <strong>{formatCurrency(remainingAmount)}</strong>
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
                        type="number"
                        min="0.01"
                        max={remainingAmount}
                        step="0.01"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        disabled={isSaving || remainingAmount <= 0}
                        required
                    />
                </div>

                <div className="order-payment-field">
                    <label htmlFor="paymentMethod">
                        Payment Method
                    </label>

                    <select
                        id="paymentMethod"
                        value={method}
                        onChange={(event) => setMethod(event.target.value)}
                        disabled={isSaving}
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
                                setTransactionReference(event.target.value)
                            }
                            placeholder="Enter transaction reference"
                            disabled={isSaving}
                        />
                    </div>
                )}

                {paymentError && (
                    <div className="order-details-error">
                        {paymentError}
                    </div>
                )}

                <div className="order-edit-actions">
                    <button
                        type="submit"
                        className="order-detail-primary-btn"
                        disabled={isSaving || remainingAmount <= 0}
                    >
                        <FaCreditCard />
                        {isSaving ? "Processing..." : "Collect Payment"}
                    </button>

                    <button
                        type="button"
                        className="order-detail-secondary-btn"
                        onClick={onCancel}
                        disabled={isSaving}
                    >
                        <FaTimes />
                        Close
                    </button>
                </div>
            </form>
        </section>
    );
};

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

    const isManager = user?.role === "Manager";
    const isEmployee = user?.role === "Employee";
    const basePath = isManager ? "/manager" : "/employee";
    const action = searchParams.get("action");

    useEffect(() => {
        dispatch(fetchOrderById(id));

        return () => {
            dispatch(clearSelectedOrder());
            dispatch(resetOrderStatus());
        };
    }, [dispatch, id]);

    const refreshOrder = async () => {
        await dispatch(fetchOrderById(id)).unwrap();
    };

    const closeAction = () => {
        setSearchParams({});
    };

    const canEditOrder =
        selectedOrder &&
        selectedOrder.paymentStatus === "Unpaid" &&
        Number(selectedOrder.amountPaid || 0) === 0 &&
        !["Completed", "Cancelled"].includes(selectedOrder.status);

    // Completed orders can still receive payment.
    // Only hide payment action when the order is cancelled or fully paid.
    const canMakePayment =
        selectedOrder &&
        isEmployee &&
        selectedOrder.status !== "Cancelled" &&
        selectedOrder.paymentStatus !== "Paid" &&
        Number(selectedOrder.totalAmount || 0) >
        Number(selectedOrder.amountPaid || 0);

    const paymentStatus = selectedOrder?.paymentStatus || "Unpaid";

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
        } catch {
            // Error is displayed through Redux state.
        }
    };

    const handleCancelOrder = async () => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel order ${selectedOrder.orderId}?`
        );

        if (!confirmed) return;

        try {
            await dispatch(cancelOrder(id)).unwrap();
            closeAction();
            await refreshOrder();
        } catch {
            // Error is displayed through Redux state.
        }
    };

    const handleStatusUpdate = async (status) => {
        if (!getNextStatuses(selectedOrder.status).includes(status)) {
            return;
        }

        try {
            await dispatch(
                updateOrderStatus({ id, status })
            ).unwrap();

            await refreshOrder();
        } catch {
            // Error is displayed through Redux state.
        }
    };

    const handlePaymentSuccess = async () => {
        closeAction();
        await refreshOrder();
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
                    onClick={() => navigate(`${basePath}/orders`)}
                >
                    <FaArrowLeft /> Back to Orders
                </button>

                <div className="order-details-empty">
                    <h3>Order Not Found</h3>
                    <p>{message || "Unable to load order details."}</p>

                    <button
                        type="button"
                        onClick={() => dispatch(fetchOrderById(id))}
                    >
                        <FaSyncAlt /> Retry
                    </button>
                </div>
            </div>
        );
    }

    const nextStatuses = getNextStatuses(selectedOrder.status);

    return (
        <div className="order-details-page">
            <div className="order-details-header">
                <div>
                    <button
                        type="button"
                        className="order-back-btn"
                        onClick={() => navigate(`${basePath}/orders`)}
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
                        {isCancelling ? "Cancelling..." : "Cancel Order"}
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
                    key={`${selectedOrder._id}-${selectedOrder.amountPaid}`}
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
                                : "-"}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Employee</span>
                        <strong>
                            {selectedOrder.employee?.name || "-"}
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
                            className={`order-payment-status ${paymentStatus.toLowerCase()}`}
                        >
                            {paymentStatus}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Amount Paid</span>
                        <strong>
                            {formatCurrency(selectedOrder.amountPaid || 0)}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Subtotal</span>
                        <strong>
                            {formatCurrency(selectedOrder.subtotal)}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>GST</span>
                        <strong>
                            {formatCurrency(selectedOrder.gstAmount)}
                        </strong>
                    </div>

                    <div className="order-detail-total">
                        <span>Total Amount</span>
                        <strong>
                            {formatCurrency(selectedOrder.totalAmount)}
                        </strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Remaining Balance</span>
                        <strong>
                            {formatCurrency(
                                Math.max(
                                    0,
                                    Number(selectedOrder.totalAmount || 0) -
                                    Number(selectedOrder.amountPaid || 0)
                                )
                            )}
                        </strong>
                    </div>

                    {paymentStatus === "Paid" && (
                        <div className="order-payment-paid-message">
                            <strong>Paid</strong>
                            <span>Payment completed successfully.</span>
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
                            {selectedOrder.items?.map((item, index) => (
                                <tr key={item._id || item.dish || index}>
                                    <td>{item.name}</td>
                                    <td>{item.quantity}</td>
                                    <td>{formatCurrency(item.price)}</td>
                                    <td>{formatCurrency(item.gstAmount)}</td>
                                    <td>
                                        {formatCurrency(
                                            Number(item.subtotal || 0) +
                                            Number(item.gstAmount || 0)
                                        )}
                                    </td>
                                </tr>
                            ))}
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
                                onClick={() => handleStatusUpdate(status)}
                            >
                                {isUpdating ? "Updating..." : status}
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default OrderDetails;
