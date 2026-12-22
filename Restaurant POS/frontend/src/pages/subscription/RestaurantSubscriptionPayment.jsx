
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../../services/api";

import {
    fetchMySubscriptionPayments,
    submitRestaurantSubscriptionPayment,
    clearOwnerPaymentError
} from "../../redux/slices/subscriptionSlice";

import "./RestaurantSubscriptionPayment.css";

const formatCurrency = (amount, currency = "INR") =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency
    }).format(Number(amount || 0));

const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getStatusClass = (status) =>
    String(status || "Pending").toLowerCase();

const RestaurantSubscriptionPayment = () => {
    const dispatch = useDispatch();

    const {
        mySubscriptionPayments = [],
        ownerPaymentLoading,
        ownerPaymentSubmitting,
        ownerPaymentError
    } = useSelector((state) => state.subscription);

    const [subscription, setSubscription] = useState(null);
    const [loadingSubscription, setLoadingSubscription] = useState(true);
    const [subscriptionError, setSubscriptionError] = useState("");

    const [paymentMethod, setPaymentMethod] = useState("UPI");
    const [transactionId, setTransactionId] = useState("");
    const [notes, setNotes] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        const loadSubscription = async () => {
            try {
                setLoadingSubscription(true);
                setSubscriptionError("");

                const response = await api.get("/subscription-payments/current");

                setSubscription(
                    response.data?.subscription ||
                    response.data?.data?.subscription ||
                    null
                );
            } catch (error) {
                setSubscriptionError(
                    error.response?.data?.message ||
                    "Unable to load your subscription details."
                );
            } finally {
                setLoadingSubscription(false);
            }
        };

        loadSubscription();
        dispatch(fetchMySubscriptionPayments());
    }, [dispatch]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSuccessMessage("");
        dispatch(clearOwnerPaymentError());

        if (!subscription?._id) {
            setSubscriptionError("Subscription information is unavailable.");
            return;
        }

        if (!transactionId.trim()) {
            return;
        }

        try {
            await dispatch(
                submitRestaurantSubscriptionPayment({
                    subscriptionId: subscription._id,
                    paymentMethod,
                    transactionId: transactionId.trim(),
                    notes: notes.trim()
                })
            ).unwrap();

            setSuccessMessage(
                "Payment request submitted. Your payment is pending verification by the administrator."
            );

            setTransactionId("");
            setNotes("");

            dispatch(fetchMySubscriptionPayments());

            const response = await api.get("/subscription-payments/current");
            setSubscription(
                response.data?.subscription ||
                response.data?.data?.subscription ||
                null
            );
        } catch {
            // Redux stores and displays the API error.
        }
    };

    if (loadingSubscription) {
        return (
            <div className="subscription-payment-page">
                <div className="subscription-payment-loading">
                    Loading subscription details...
                </div>
            </div>
        );
    }

    const plan = subscription?.plan;


    return (
        <div className="subscription-payment-page">
            <div className="subscription-payment-container">

                <div className="subscription-payment-heading">
                    <div>
                        <span className="subscription-payment-eyebrow">
                            ACCOUNT SUBSCRIPTION
                        </span>

                        <h1>Subscription & Payment</h1>

                        <p>
                            Manage your restaurant subscription and submit
                            payment details for verification.
                        </p>
                    </div>
                </div>

                {subscriptionError && (
                    <div className="subscription-payment-alert error">
                        {subscriptionError}
                    </div>
                )}

                {successMessage && (
                    <div className="subscription-payment-alert success">
                        {successMessage}
                    </div>
                )}

                {ownerPaymentError && (
                    <div className="subscription-payment-alert error">
                        {ownerPaymentError}
                    </div>
                )}

                {subscription && (
                    <div className="subscription-payment-plan-card">
                        <div className="subscription-payment-plan-top">
                            <div>
                                <span className="subscription-payment-label">
                                    CURRENT PLAN
                                </span>

                                <h2>{plan?.name || "Subscription Plan"}</h2>

                                <p>
                                    {plan?.description ||
                                        "Restaurant subscription"}
                                </p>
                            </div>

                            <span
                                className={`subscription-status ${getStatusClass(
                                    subscription.status
                                )}`}
                            >
                                {subscription.status}
                            </span>
                        </div>

                        <div className="subscription-payment-plan-details">
                            <div>
                                <span>Plan Amount</span>
                                <strong>
                                    {formatCurrency(
                                        subscription.amount ?? plan?.price,
                                        subscription.currency || plan?.currency || "INR"
                                    )}
                                </strong>
                            </div>

                            <div>
                                <span>Start Date</span>
                                <strong>
                                    {formatDate(subscription.startDate)}
                                </strong>
                            </div>

                            <div>
                                <span>Expiry Date</span>
                                <strong>
                                    {formatDate(subscription.endDate)}
                                </strong>
                            </div>

                            <div>
                                <span>Payment Status</span>
                                <strong>
                                    {subscription.paymentStatus || "Not Available"}
                                </strong>
                            </div>
                        </div>
                    </div>
                )}

                {subscription && (
                    <div className="subscription-payment-form-card">
                        <div className="subscription-payment-section-heading">
                            <div>
                                <h2>Submit Payment Details</h2>
                                <p>
                                    Complete your payment using the payment
                                    details shared by the administrator.
                                    Then enter your transaction reference below.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="subscription-payment-form-grid">

                                <div className="subscription-payment-field">
                                    <label>Payment Method</label>

                                    <select
                                        value={paymentMethod}
                                        onChange={(event) =>
                                            setPaymentMethod(event.target.value)
                                        }
                                    >
                                        <option value="UPI">UPI</option>
                                        <option value="Net Banking">
                                            Net Banking
                                        </option>
                                        <option value="Cash">Cash</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div className="subscription-payment-field">
                                    <label>Transaction ID / UTR Number</label>

                                    <input
                                        type="text"
                                        value={transactionId}
                                        onChange={(event) =>
                                            setTransactionId(event.target.value)
                                        }
                                        placeholder="Enter transaction reference"
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div className="subscription-payment-field full">
                                    <label>Additional Notes (Optional)</label>

                                    <textarea
                                        value={notes}
                                        onChange={(event) =>
                                            setNotes(event.target.value)
                                        }
                                        placeholder="Add any additional payment information"
                                        rows={3}
                                        maxLength={500}
                                    />
                                </div>
                            </div>

                            <div className="subscription-payment-info">
                                Payment will remain pending until the
                                administrator verifies your transaction.
                            </div>

                            <button
                                type="submit"
                                className="subscription-payment-submit"
                                disabled={
                                    ownerPaymentSubmitting ||
                                    subscription.status === "Pending" ||
                                    subscription.status === "Cancelled" ||
                                    subscription.status === "Suspended"
                                }
                            >
                                {ownerPaymentSubmitting
                                    ? "Submitting..."
                                    : "Submit Payment for Verification"}
                            </button>
                        </form>
                    </div>
                )}

                <div className="subscription-payment-history-card">
                    <div className="subscription-payment-section-heading">
                        <div>
                            <h2>Payment History</h2>
                            <p>Track your previously submitted payments.</p>
                        </div>
                    </div>

                    {ownerPaymentLoading ? (
                        <div className="subscription-payment-empty">
                            Loading payment history...
                        </div>
                    ) : mySubscriptionPayments.length === 0 ? (
                        <div className="subscription-payment-empty">
                            No subscription payments found.
                        </div>
                    ) : (
                        <div className="subscription-payment-table-wrapper">
                            <table className="subscription-payment-table">
                                <thead>
                                    <tr>
                                        <th>Payment ID</th>
                                        <th>Amount</th>
                                        <th>Method</th>
                                        <th>Transaction ID</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {mySubscriptionPayments.map((payment) => (
                                        <tr key={payment._id}>
                                            <td>
                                                {payment.paymentId || payment._id}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    payment.amount,
                                                    payment.currency || "INR"
                                                )}
                                            </td>

                                            <td>{payment.paymentMethod}</td>

                                            <td>
                                                {payment.transactionId || "-"}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    payment.createdAt ||
                                                    payment.paidAt
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`subscription-status ${getStatusClass(
                                                        payment.status
                                                    )}`}
                                                >
                                                    {payment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default RestaurantSubscriptionPayment;
